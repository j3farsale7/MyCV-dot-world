// src/lib/accountAuth.ts
import { createHash, randomBytes } from 'node:crypto';
import type { Collection, WithId } from 'mongodb';
import { getMongoDb } from './mongodb';
import {
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from './passwordHash';
import {
  sendEmailVerificationMessage,
  sendPasswordResetMessage,
} from './authEmail';
import { isEmailBlocked } from './blocklist';

const emailVerificationTokenMaxAgeMs =
  (Number(process.env.EMAIL_VERIFICATION_TOKEN_HOURS) || 24) * 60 * 60 * 1000;
const passwordResetTokenMaxAgeMs =
  (Number(process.env.PASSWORD_RESET_TOKEN_HOURS) || 1) * 60 * 60 * 1000;

// Account lockout configuration
const MAX_FAILED_ATTEMPTS = 7;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

type PasswordUserDocument = {
  id: string;
  email: string;
  emailNormalized: string;
  passwordHash: string;
  emailVerifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
  tokenVersion: number;
  failedLoginAttempts: number;
  lockedUntil: string | null;
  lastActiveAt: string | null; // Added for Active Sessions tracking
  // TOTP fields for admin 2FA
  totpSecret: string | null;        // base32 encoded secret (only for admins)
  totpEnrolled: boolean;            // has user completed TOTP enrollment?
  totpEnrolledAt: string | null;    // when did they enroll?
};

type EmailVerificationTokenDocument = {
  tokenHash: string;
  userId: string;
  emailNormalized: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
};

type PasswordResetTokenDocument = {
  tokenHash: string;
  userId: string;
  emailNormalized: string;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
};

type PublicAuthUser = {
  id: string;
  email: string;
  tokenVersion: number;
};

type RegisterResult = { email: string; sent: boolean };
type PasswordResetRequestResult = { email: string; sent: boolean };

let passwordUserIndexesReady = false;
let emailVerificationIndexesReady = false;
let passwordResetIndexesReady = false;

function createId(prefix: string) {
  return `${prefix}-${randomBytes(12).toString('hex')}`;
}

function createRawToken() {
  return randomBytes(32).toString('base64url');
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function toPublicAuthUser(
  user: PasswordUserDocument | WithId<PasswordUserDocument>
): PublicAuthUser {
  return {
    id: user.id,
    email: user.email,
    tokenVersion: user.tokenVersion ?? 0,
  };
}

async function getPasswordUsersCollection(): Promise<Collection<PasswordUserDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<PasswordUserDocument>('passwordUsers');
  if (!passwordUserIndexesReady) {
    await collection.createIndex({ id: 1 }, { unique: true });
    await collection.createIndex({ emailNormalized: 1 }, { unique: true });
    passwordUserIndexesReady = true;
  }
  return collection;
}

async function getEmailVerificationTokensCollection(): Promise<Collection<EmailVerificationTokenDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<EmailVerificationTokenDocument>('emailVerificationTokens');
  if (!emailVerificationIndexesReady) {
    await collection.createIndex({ tokenHash: 1 }, { unique: true });
    await collection.createIndex({ userId: 1 });
    await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 7 });
    emailVerificationIndexesReady = true;
  }
  return collection;
}

async function getPasswordResetTokensCollection(): Promise<Collection<PasswordResetTokenDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<PasswordResetTokenDocument>('passwordResetTokens');
  if (!passwordResetIndexesReady) {
    await collection.createIndex({ tokenHash: 1 }, { unique: true });
    await collection.createIndex({ userId: 1 });
    await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 7 });
    passwordResetIndexesReady = true;
  }
  return collection;
}

export class AccountAuthError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'AccountAuthError';
    this.code = code;
  }
}

async function assertEmailNotBlocked(email: string): Promise<void> {
  const blocked = await isEmailBlocked(email);
  if (blocked) {
    throw new AccountAuthError('blocked', 'This email address has been blocked.');
  }
}

async function assertEmailRateLimit(email: string, ip: string) {
  const db = await getMongoDb();
  const collection = db.collection('emailRateLimits');
  const today = new Date().toISOString().split('T')[0];
  const emailKey = `email:${email}:${today}`;
  const ipKey = `ip:${ip}:${today}`;
  const [emailDoc, ipDoc] = await Promise.all([
    collection.findOne({ key: emailKey }),
    collection.findOne({ key: ipKey }),
  ]);
  if ((emailDoc?.count ?? 0) >= 3) {
    throw new AccountAuthError('email-rate-limited', 'This email has reached the daily limit of 3 emails. Please try again tomorrow.');
  }
  if ((ipDoc?.count ?? 0) >= 20) {
    throw new AccountAuthError('ip-rate-limited', 'Too many requests from your network today. Please try again tomorrow.');
  }
  await Promise.all([
    collection.updateOne({ key: emailKey }, { $inc: { count: 1 }, $setOnInsert: { createdAt: new Date() } }, { upsert: true }),
    collection.updateOne({ key: ipKey }, { $inc: { count: 1 }, $setOnInsert: { createdAt: new Date() } }, { upsert: true }),
  ]);
}

export function validateRegistrationInput({
  email, password, confirmPassword, agreedToTerms,
}: {
  email: string; password: string; confirmPassword: string; agreedToTerms: boolean;
}) {
  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail)) {
    throw new AccountAuthError('invalid-email', 'Enter a valid email address.');
  }
  if (password !== confirmPassword) {
    throw new AccountAuthError('password-mismatch', 'Passwords do not match.');
  }
  const passwordValidation = validatePasswordStrength(password);
  if (!passwordValidation.valid) {
    throw new AccountAuthError('weak-password', passwordValidation.errors.join(' '));
  }
  if (!agreedToTerms) {
    throw new AccountAuthError('terms-not-agreed', 'You must agree to the terms of use.');
  }
  return { email: normalizedEmail, password };
}

export function validateNewPasswordInput({
  password, confirmPassword,
}: {
  password: string; confirmPassword: string;
}) {
  if (password !== confirmPassword) {
    throw new AccountAuthError('password-mismatch', 'Passwords do not match.');
  }
  const passwordValidation = validatePasswordStrength(password);
  if (!passwordValidation.valid) {
    throw new AccountAuthError('weak-password', passwordValidation.errors.join(' '));
  }
  return password;
}

async function createEmailVerificationToken({ userId, emailNormalized }: { userId: string; emailNormalized: string }) {
  const collection = await getEmailVerificationTokensCollection();
  const now = new Date();
  const rawToken = createRawToken();
  await collection.insertOne({
    tokenHash: hashToken(rawToken),
    userId,
    emailNormalized,
    expiresAt: new Date(now.getTime() + emailVerificationTokenMaxAgeMs).toISOString(),
    usedAt: null,
    createdAt: now.toISOString(),
  });
  return rawToken;
}

async function createPasswordResetToken({ userId, emailNormalized }: { userId: string; emailNormalized: string }) {
  const collection = await getPasswordResetTokensCollection();
  const now = new Date();
  const rawToken = createRawToken();
  await collection.insertOne({
    tokenHash: hashToken(rawToken),
    userId,
    emailNormalized,
    expiresAt: new Date(now.getTime() + passwordResetTokenMaxAgeMs).toISOString(),
    usedAt: null,
    createdAt: now.toISOString(),
  });
  return rawToken;
}

export async function startEmailRegistration({
  email, password, confirmPassword, agreedToTerms, ip,
}: {
  email: string; password: string; confirmPassword: string; agreedToTerms: boolean; ip: string;
}): Promise<RegisterResult> {
  const validated = validateRegistrationInput({ email, password, confirmPassword, agreedToTerms });
  await assertEmailNotBlocked(validated.email);
  await assertEmailRateLimit(validated.email, ip);
  const users = await getPasswordUsersCollection();
  const now = new Date().toISOString();
  const existingUser = await users.findOne({ emailNormalized: validated.email });
  if (existingUser?.emailVerifiedAt) {
    throw new AccountAuthError('email-taken', 'An account with this email already exists. Please sign in.');
  }
  const passwordHash = await hashPassword(validated.password);
  const userId = existingUser?.id ?? createId('user');
  if (existingUser) {
    await users.updateOne(
      { id: userId },
      {
        $set: {
          email: validated.email,
          emailNormalized: validated.email,
          passwordHash,
          updatedAt: now,
          failedLoginAttempts: 0,
          lockedUntil: null,
          lastActiveAt: null,
          tokenVersion: (existingUser.tokenVersion ?? 0) + 1
        }
      }
    );
  } else {
    await users.insertOne({
      id: userId,
      email: validated.email,
      emailNormalized: validated.email,
      passwordHash,
      emailVerifiedAt: null,
      createdAt: now,
      updatedAt: now,
      tokenVersion: 0,
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastActiveAt: null,
      totpSecret: null,
      totpEnrolled: false,
      totpEnrolledAt: null,
    });
  }
  const verificationToken = await createEmailVerificationToken({ userId, emailNormalized: validated.email });
  await sendEmailVerificationMessage({ email: validated.email, token: verificationToken });
  return { email: validated.email, sent: true };
}

export async function resendEmailVerification(email: string, ip: string) {
  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail)) {
    throw new AccountAuthError('invalid-email', 'Enter a valid email address.');
  }
  await assertEmailNotBlocked(normalizedEmail);
  await assertEmailRateLimit(normalizedEmail, ip);
  const users = await getPasswordUsersCollection();
  const user = await users.findOne({ emailNormalized: normalizedEmail });
  if (!user || user.emailVerifiedAt) {
    throw new AccountAuthError('account-verified', 'This account is already verified. You can sign in.');
  }
  const verificationToken = await createEmailVerificationToken({ userId: user.id, emailNormalized: normalizedEmail });
  await sendEmailVerificationMessage({ email: normalizedEmail, token: verificationToken });
  return { email: normalizedEmail, sent: true };
}

export async function consumeEmailVerificationTokenForSignIn(rawToken: string): Promise<PublicAuthUser | null> {
  const tokens = await getEmailVerificationTokensCollection();
  const users = await getPasswordUsersCollection();
  const tokenHash = hashToken(rawToken);
  const now = new Date();
  const token = await tokens.findOne({ tokenHash, usedAt: null });
  if (!token) return null;
  if (new Date(token.expiresAt).getTime() <= now.getTime()) return null;
  const user = await users.findOne({ id: token.userId, emailNormalized: token.emailNormalized });
  if (!user) return null;
  const blocked = await isEmailBlocked(user.emailNormalized);
  if (blocked) return null;
  const nowIso = now.toISOString();
  await users.updateOne(
    { id: user.id },
    { $set: { emailVerifiedAt: user.emailVerifiedAt ?? nowIso, updatedAt: nowIso, failedLoginAttempts: 0, lockedUntil: null } }
  );
  await tokens.updateOne({ tokenHash }, { $set: { usedAt: nowIso } });
  return toPublicAuthUser({ ...user, emailVerifiedAt: user.emailVerifiedAt ?? nowIso });
}

export async function authenticatePasswordUser({
  email, password,
}: {
  email: string; password: string;
}): Promise<PublicAuthUser | null> {
  const normalizedEmail = normalizeEmail(email);
  const blocked = await isEmailBlocked(normalizedEmail);
  if (blocked) return null;
  const users = await getPasswordUsersCollection();
  const user = await users.findOne({ emailNormalized: normalizedEmail });
  if (!user || !user.emailVerifiedAt) return null;
  // Check account lockout
  const now = new Date();
  if (user.lockedUntil) {
    const lockedUntilDate = new Date(user.lockedUntil);
    if (lockedUntilDate.getTime() > now.getTime()) {
      return null;
    }
    await users.updateOne(
      { id: user.id },
      { $set: { lockedUntil: null, failedLoginAttempts: 0 } }
    );
  }
  const passwordMatches = await verifyPassword({ password, storedHash: user.passwordHash });
  if (!passwordMatches) {
    const failedAttempts = (user.failedLoginAttempts ?? 0) + 1;
    const updateFields: Record<string, unknown> = {
      failedLoginAttempts: failedAttempts,
    };
    if (failedAttempts >= MAX_FAILED_ATTEMPTS) {
      updateFields.lockedUntil = new Date(now.getTime() + LOCKOUT_DURATION_MS).toISOString();
    }
    await users.updateOne({ id: user.id }, { $set: updateFields });
    return null;
  }
  await users.updateOne(
    { id: user.id },
    { $set: { failedLoginAttempts: 0, lockedUntil: null } }
  );
  return toPublicAuthUser(user);
}

export async function startPasswordReset(email: string, ip: string): Promise<PasswordResetRequestResult> {
  const normalizedEmail = normalizeEmail(email);
  if (!isValidEmail(normalizedEmail)) {
    throw new AccountAuthError('invalid-email', 'Enter a valid email address.');
  }
  await assertEmailNotBlocked(normalizedEmail);
  await assertEmailRateLimit(normalizedEmail, ip);
  const users = await getPasswordUsersCollection();
  const user = await users.findOne({ emailNormalized: normalizedEmail });
  if (!user || !user.emailVerifiedAt) {
    throw new AccountAuthError('account-not-found', 'No verified account found with this email.');
  }
  const resetToken = await createPasswordResetToken({ userId: user.id, emailNormalized: normalizedEmail });
  await sendPasswordResetMessage({ email: normalizedEmail, token: resetToken });
  return { email: normalizedEmail, sent: true };
}

export async function resetPasswordWithToken({
  token, password, confirmPassword,
}: {
  token: string; password: string; confirmPassword: string;
}) {
  const validatedPassword = validateNewPasswordInput({ password, confirmPassword });
  const tokens = await getPasswordResetTokensCollection();
  const users = await getPasswordUsersCollection();
  const tokenHash = hashToken(token);
  const now = new Date();
  const tokenDocument = await tokens.findOne({ tokenHash, usedAt: null });
  if (!tokenDocument) {
    throw new AccountAuthError('invalid-reset-token', 'This reset link is invalid or has already been used.');
  }
  if (new Date(tokenDocument.expiresAt).getTime() <= now.getTime()) {
    throw new AccountAuthError('expired-reset-token', 'This reset link has expired.');
  }
  const user = await users.findOne({ id: tokenDocument.userId, emailNormalized: tokenDocument.emailNormalized });
  if (!user) {
    throw new AccountAuthError('invalid-reset-token', 'This reset link is invalid.');
  }
  const blocked = await isEmailBlocked(user.emailNormalized);
  if (blocked) {
    throw new AccountAuthError('blocked', 'This email address has been blocked.');
  }
  const nowIso = now.toISOString();
  const passwordHash = await hashPassword(validatedPassword);
  await users.updateOne(
    { id: user.id },
    {
      $set: {
        passwordHash,
        emailVerifiedAt: user.emailVerifiedAt ?? nowIso,
        updatedAt: nowIso,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
      $inc: { tokenVersion: 1 },
    }
  );
  await tokens.updateOne({ tokenHash }, { $set: { usedAt: nowIso } });
  return toPublicAuthUser({ ...user, tokenVersion: (user.tokenVersion ?? 0) + 1 });
}

export async function invalidateUserSessions(userId: string): Promise<void> {
  const users = await getPasswordUsersCollection();
  await users.updateOne(
    { id: userId },
    { 
      $inc: { tokenVersion: 1 }, 
      $set: { 
        updatedAt: new Date().toISOString(),
        lastActiveAt: null // Instantly drops user from "Active Sessions" metric
      } 
    }
  );
}

// TOTP Management Functions for Admin 2FA
export async function getUserTotpStatus(userId: string): Promise<{
  hasSecret: boolean;
  enrolled: boolean;
  enrolledAt: string | null;
}> {
  const users = await getPasswordUsersCollection();
  const user = await users.findOne({ id: userId });
  if (!user) {
    return { hasSecret: false, enrolled: false, enrolledAt: null };
  }
  return {
    hasSecret: Boolean(user.totpSecret),
    enrolled: user.totpEnrolled ?? false,
    enrolledAt: user.totpEnrolledAt ?? null,
  };
}

export async function setTotpSecret(userId: string, secret: string): Promise<void> {
  const users = await getPasswordUsersCollection();
  await users.updateOne(
    { id: userId },
    {
      $set: {
        totpSecret: secret,
        totpEnrolled: false,
        totpEnrolledAt: null,
        updatedAt: new Date().toISOString(),
      }
    }
  );
}

export async function completeTotpEnrollment(userId: string): Promise<void> {
  const users = await getPasswordUsersCollection();
  await users.updateOne(
    { id: userId },
    {
      $set: {
        totpEnrolled: true,
        totpEnrolledAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    }
  );
}

export async function getTotpSecret(userId: string): Promise<string | null> {
  const users = await getPasswordUsersCollection();
  const user = await users.findOne({ id: userId });
  return user?.totpSecret ?? null;
}

export async function resetTotp(userId: string): Promise<void> {
  const users = await getPasswordUsersCollection();
  await users.updateOne(
    { id: userId },
    {
      $set: {
        totpSecret: null,
        totpEnrolled: false,
        totpEnrolledAt: null,
        updatedAt: new Date().toISOString(),
      }
    }
  );
}