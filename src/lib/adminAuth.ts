// src/lib/adminAuth.ts
import { auth } from '@/auth';
import { cookies } from 'next/headers';
import { createHash, timingSafeEqual } from 'node:crypto';
import { getUserTotpStatus } from './accountAuth';

const TOTP_SESSION_COOKIE = 'admin_totp_verified';
const TOTP_SESSION_MAX_AGE = 24 * 60 * 60; // 24 hours

export async function isAdmin(): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.email) return false;
  const adminEmails = process.env.ADMIN_EMAILS?.split(',').map(e => e.trim().toLowerCase()) || [];
  return adminEmails.includes(session.user.email.toLowerCase());
}

export async function isAdminTotpEnrolled(): Promise<boolean> {
  const session = await auth();
  if (!session?.user?.id) return false;
  
  const status = await getUserTotpStatus(session.user.id);
  return status.enrolled;
}

export async function isAdminTotpVerified(): Promise<boolean> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(TOTP_SESSION_COOKIE);
  if (!cookie?.value) return false;

  try {
    const parts = cookie.value.split('.');
    if (parts.length !== 3) return false;

    const [timestampStr, userId, signature] = parts;
    const timestamp = parseInt(timestampStr, 10);
    if (isNaN(timestamp)) return false;

    if (Date.now() - timestamp > TOTP_SESSION_MAX_AGE * 1000) return false;

    // Use a server-side secret for cookie signing (not the user's TOTP secret)
    const cookieSecret = process.env.AUTH_SECRET;
    if (!cookieSecret) return false;
    const expectedSig = createHash('sha256')
      .update(`${timestamp}.${userId}.${cookieSecret}`)
      .digest('hex');

    const sigBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expectedSig);
    if (sigBuffer.length !== expectedBuffer.length) return false;

    return timingSafeEqual(sigBuffer, expectedBuffer);
  } catch {
    return false;
  }
}

export function createTotpSessionCookie(userId: string): {
  name: string;
  value: string;
  options: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: 'lax' | 'strict' | 'none';
    maxAge: number;
    path: string;
  };
} {
  const timestamp = Date.now();
  const cookieSecret = process.env.AUTH_SECRET;
  if (!cookieSecret) throw new Error('AUTH_SECRET is required for admin sessions');
  const signature = createHash('sha256')
    .update(`${timestamp}.${userId}.${cookieSecret}`)
    .digest('hex');

  return {
    name: TOTP_SESSION_COOKIE,
    value: `${timestamp}.${userId}.${signature}`,
    options: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      maxAge: TOTP_SESSION_MAX_AGE,
      path: '/',
    },
  };
}

export async function isAdminFullyAuthenticated(): Promise<boolean> {
  const isAdm = await isAdmin();
  if (!isAdm) return false;
  
  const enrolled = await isAdminTotpEnrolled();
  if (!enrolled) return false;
  
  return isAdminTotpVerified();
}