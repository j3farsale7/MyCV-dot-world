// src/lib/whatsappVerification.ts
import { createHash, randomInt } from 'node:crypto';
import type { Collection } from 'mongodb';
import { getMongoDb } from './mongodb';
import { whatsappService } from './whatsappService';
import { checkRateLimit } from './rateLimiter';

const CODE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_VERIFY_ATTEMPTS = 5;

type WhatsAppVerificationDoc = {
  userId: string;
  phoneNumber: string; // E.164 normalized
  codeHash: string;
  expiresAt: Date;
  usedAt: Date | null;
  attempts: number;
  createdAt: Date;
};

type WhatsAppUserFields = {
  whatsappVerified: boolean;
  whatsappNumber: string | null;
  whatsappVerifiedAt: string | null;
};

let indexesReady = false;

async function getVerificationsCollection(): Promise<
  Collection<WhatsAppVerificationDoc>
> {
  const db = await getMongoDb();
  const col = db.collection<WhatsAppVerificationDoc>('whatsappVerifications');
  if (!indexesReady) {
    await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await col.createIndex({ userId: 1, usedAt: 1 });
    indexesReady = true;
  }
  return col;
}

function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex');
}

function generateSixDigitCode(): string {
  // randomInt is exclusive on the upper bound
  return String(randomInt(100000, 1000000));
}

export function normalizePhoneE164(raw: string): string {
  const trimmed = raw.trim();
  const withPlus = trimmed.startsWith('+') ? trimmed : `+${trimmed}`;
  const digits = withPlus.replace(/[^\d]/g, '');
  if (digits.length < 8 || digits.length > 15) {
    throw new Error('Please enter a valid phone number with country code.');
  }
  return `+${digits}`;
}

export class WhatsAppVerificationError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'WhatsAppVerificationError';
    this.code = code;
  }
}

/**
 * Generates a code, stores its hash, and sends it over WhatsApp.
 * Applies per-user + per-IP rate limits.
 */
export async function sendWhatsAppCode(args: {
  userId: string;
  phoneE164: string;
  ip: string;
}): Promise<{ sent: boolean }> {
  const { userId, ip } = args;
  const phoneE164 = normalizePhoneE164(args.phoneE164);

  // Rate limits: 3 codes / user / hour, 10 codes / IP / hour
  const userLimit = await checkRateLimit(
    `wa-send:${userId}`,
    3,
    60 * 60 * 1000,
  );
  if (!userLimit.allowed) {
    throw new WhatsAppVerificationError(
      'user-rate-limited',
      'Too many codes requested. Please wait before trying again.',
    );
  }

  const ipLimit = await checkRateLimit(`wa-ip:${ip}`, 10, 60 * 60 * 1000);
  if (!ipLimit.allowed) {
    throw new WhatsAppVerificationError(
      'ip-rate-limited',
      'Too many requests from this network. Please try again later.',
    );
  }

  const code = generateSixDigitCode();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + CODE_TTL_MS);

  const col = await getVerificationsCollection();
  await col.insertOne({
    userId,
    phoneNumber: phoneE164,
    codeHash: hashCode(code),
    expiresAt,
    usedAt: null,
    attempts: 0,
    createdAt: now,
  });

  const message =
    `Resume Builder verification code: ${code}\n\n` +
    `This code expires in 10 minutes. Do not share it with anyone.`;

  const sent = await whatsappService.sendMessage(phoneE164, message);
  if (!sent) {
    throw new WhatsAppVerificationError(
      'send-failed',
      'Could not deliver the WhatsApp message. Please check the number and try again.',
    );
  }

  return { sent: true };
}

/**
 * Validates the code. On success, sets whatsappVerified + whatsappNumber
 * on the user document.
 */
export async function verifyWhatsAppCode(args: {
  userId: string;
  phoneE164: string;
  code: string;
}): Promise<{ verified: boolean }> {
  const { userId, code } = args;
  const phoneE164 = normalizePhoneE164(args.phoneE164);
  const trimmedCode = code.trim();

  if (!/^\d{6}$/.test(trimmedCode)) {
    throw new WhatsAppVerificationError(
      'invalid-code-format',
      'Code must be 6 digits.',
    );
  }

  const col = await getVerificationsCollection();
  const now = new Date();

  // Find the most recent unused code for this user+number
  const doc = await col.findOne(
    {
      userId,
      phoneNumber: phoneE164,
      usedAt: null,
    },
    { sort: { createdAt: -1 } },
  );

  if (!doc) {
    throw new WhatsAppVerificationError(
      'no-code-found',
      'No active verification code. Please request a new one.',
    );
  }

  // Increment attempts regardless of outcome (brute-force protection)
  await col.updateOne({ _id: doc._id }, { $inc: { attempts: 1 } });

  if (doc.attempts >= MAX_VERIFY_ATTEMPTS) {
    await col.updateOne(
      { _id: doc._id },
      { $set: { usedAt: now } },
    );
    throw new WhatsAppVerificationError(
      'too-many-attempts',
      'Too many incorrect attempts. Please request a new code.',
    );
  }

  if (doc.expiresAt.getTime() <= now.getTime()) {
    throw new WhatsAppVerificationError(
      'expired-code',
      'This code has expired. Please request a new one.',
    );
  }

  if (doc.codeHash !== hashCode(trimmedCode)) {
    throw new WhatsAppVerificationError(
      'wrong-code',
      'That code is incorrect.',
    );
  }

  // Mark code used
  await col.updateOne({ _id: doc._id }, { $set: { usedAt: now } });

  // Flip the user's verified flag
  const db = await getMongoDb();
  await db.collection('passwordUsers').updateOne(
    { id: userId },
    {
      $set: {
        whatsappVerified: true,
        whatsappNumber: phoneE164,
        whatsappVerifiedAt: now.toISOString(),
        updatedAt: now.toISOString(),
      } as WhatsAppUserFields & { updatedAt: string },
    },
  );

  return { verified: true };
}

/**
 * Reads the current WhatsApp verification state for a user.
 */
export async function getWhatsAppStatusForUser(
  userId: string,
): Promise<WhatsAppUserFields> {
  const db = await getMongoDb();
  const user = await db
    .collection<WhatsAppUserFields & { id: string }>('passwordUsers')
    .findOne({ id: userId }, { projection: { _id: 0 } });

  return {
    whatsappVerified: Boolean(user?.whatsappVerified),
    whatsappNumber: user?.whatsappNumber ?? null,
    whatsappVerifiedAt: user?.whatsappVerifiedAt ?? null,
  };
}

/**
 * Allows a user to remove their WhatsApp verification from settings.
 */
export async function clearWhatsAppVerification(
  userId: string,
): Promise<void> {
  const db = await getMongoDb();
  await db.collection('passwordUsers').updateOne(
    { id: userId },
    {
      $set: {
        whatsappVerified: false,
        whatsappNumber: null,
        whatsappVerifiedAt: null,
        updatedAt: new Date().toISOString(),
      } as WhatsAppUserFields & { updatedAt: string },
    },
  );
}