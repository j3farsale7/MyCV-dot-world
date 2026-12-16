// src/lib/passwordHash.ts
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const keyLength = 64;
const passwordHashPrefix = 'scrypt';

// Common passwords that should be rejected
const COMMON_PASSWORDS = new Set([
  'password', 'password1', 'password123', '12345678', '123456789',
  '1234567890', 'qwerty123', 'qwertyui', 'letmein1', 'welcome1',
  'monkey123', 'dragon12', 'master12', 'abc12345', 'admin123',
  'iloveyou', 'princess', 'football', 'baseball', 'superman',
]);

export type PasswordValidationResult = {
  valid: boolean;
  errors: string[];
};

export function validatePasswordStrength(password: string): PasswordValidationResult {
  const errors: string[] = [];

  if (password.length < 10) {
    errors.push('Password must be at least 10 characters.');
  }
  if (password.length > 128) {
    errors.push('Password must not exceed 128 characters.');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('Password must include at least one lowercase letter.');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('Password must include at least one uppercase letter.');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('Password must include at least one number.');
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    errors.push('Password must include at least one special character (!@#$%^&*...).');
  }
  if (COMMON_PASSWORDS.has(password.toLowerCase())) {
    errors.push('This password is too common. Please choose a different one.');
  }

  // ✅ Sequential characters check has been removed!

  return {
    valid: errors.length === 0,
    errors: [...new Set(errors)], // deduplicate
  };
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString('hex');
  const derivedKey = (await scrypt(password, salt, keyLength)) as Buffer;
  return `${passwordHashPrefix}$${salt}$${derivedKey.toString('hex')}`;
}

export async function verifyPassword({
  password,
  storedHash,
}: {
  password: string;
  storedHash: string;
}) {
  const [prefix, salt, storedKey] = storedHash.split('$');
  if (prefix !== passwordHashPrefix || !salt || !storedKey) {
    return false;
  }

  const storedKeyBuffer = Buffer.from(storedKey, 'hex');
  const derivedKey = (await scrypt(password, salt, storedKeyBuffer.length)) as Buffer;

  if (storedKeyBuffer.length !== derivedKey.length) {
    return false;
  }
  return timingSafeEqual(storedKeyBuffer, derivedKey);
}