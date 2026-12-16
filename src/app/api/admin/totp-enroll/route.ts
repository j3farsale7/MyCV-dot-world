// src/app/api/admin/totp-enroll/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { isAdmin, createTotpSessionCookie } from '@/lib/adminAuth';
import { verifyTotpCode } from '@/lib/adminTotp';
import { getTotpSecret, completeTotpEnrollment } from '@/lib/accountAuth';
import { checkRateLimit } from '@/lib/rateLimiter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const session = await auth();
  const isAdm = await isAdmin();

  if (!isAdm || !session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;

  // Rate limit enrollment attempts
/*   const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') || '127.0.0.1'; */
  const { allowed } = await checkRateLimit(`totp-enroll:${userId}`, 5, 60000);
  if (!allowed) {
    return NextResponse.json({ error: 'Too many attempts. Please wait a minute.' }, { status: 429 });
  }

  let body: { code?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { code } = body;
  if (!code || typeof code !== 'string') {
    return NextResponse.json({ error: 'Code is required' }, { status: 400 });
  }

  // Get the user's TOTP secret
  const secret = await getTotpSecret(userId);
  if (!secret) {
    return NextResponse.json({ error: 'TOTP not initialized. Please refresh the page.' }, { status: 400 });
  }

  // Verify the code
  const isValid = verifyTotpCode(secret, code);
  if (!isValid) {
    return NextResponse.json({ error: 'Invalid code. Please try again.' }, { status: 403 });
  }

  // Mark as enrolled
  await completeTotpEnrollment(userId);

  // Set session cookie
  const response = NextResponse.json({ success: true });
  const cookie = createTotpSessionCookie(userId);
  response.cookies.set(cookie.name, cookie.value, cookie.options);

  return response;
}