// src/lib/adminTotp.ts
import { createHmac, randomBytes, timingSafeEqual as cryptoTimingSafeEqual } from 'node:crypto';

const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const TOTP_STEP_SECONDS = 30;
const TOTP_DIGITS = 6;

export function generateTotpSecret(): string {
  const bytes = randomBytes(20);
  let secret = '';
  let bits = 0;
  let value = 0;
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      secret += BASE32_CHARS[(value >>> bits) & 0x1f];
    }
  }
  if (bits > 0) {
    secret += BASE32_CHARS[(value << (5 - bits)) & 0x1f];
  }
  return secret;
}

function base32Decode(encoded: string): Buffer {
  const cleaned = encoded.replace(/[\s=]/g, '').toUpperCase();
  let bits = 0;
  let value = 0;
  const output: number[] = [];
  for (const char of cleaned) {
    const idx = BASE32_CHARS.indexOf(char);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      output.push((value >>> bits) & 0xff);
    }
  }
  return Buffer.from(output);
}

function hotp(secret: Buffer, counter: number): string {
  const counterBuffer = Buffer.alloc(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    counterBuffer[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const hmac = createHmac('sha1', secret).update(counterBuffer).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const otp = code % Math.pow(10, TOTP_DIGITS);
  return otp.toString().padStart(TOTP_DIGITS, '0');
}

export function generateTotpCode(secret: string, timeStep?: number): string {
  const counter = timeStep ?? Math.floor(Date.now() / 1000 / TOTP_STEP_SECONDS);
  const secretBuffer = base32Decode(secret);
  return hotp(secretBuffer, counter);
}

export function verifyTotpCode(
  secret: string,
  code: string,
  window: number = 1
): boolean {
  if (!secret || !code || typeof code !== 'string') return false;
  const cleanedCode = code.replace(/\s/g, '');
  if (!/^\d{6}$/.test(cleanedCode)) return false;

  const currentStep = Math.floor(Date.now() / 1000 / TOTP_STEP_SECONDS);
  for (let i = -window; i <= window; i++) {
    const expected = generateTotpCode(secret, currentStep + i);
    if (timingSafeEqual(expected, cleanedCode)) return true;
  }
  return false;
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return cryptoTimingSafeEqual(bufA, bufB);
}

export function buildOtpAuthUrl(
  secret: string,
  email: string,
  issuer: string = 'Resume Builder Admin'
): string {
  const encodedIssuer = encodeURIComponent(issuer);
  const encodedEmail = encodeURIComponent(email);
  return `otpauth://totp/${encodedIssuer}:${encodedEmail}?secret=${secret}&issuer=${encodedIssuer}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_STEP_SECONDS}`;
}