// src/app/api/turnstile/verify/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { getClientIp } from '@/lib/getClientIp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { token?: unknown };
    const token = typeof body.token === 'string' ? body.token : '';

    if (!token) {
      return NextResponse.json(
        { error: 'Missing or invalid token' },
        { status: 400 }
      );
    }

/*     const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      req.headers.get('x-real-ip') ||
      '127.0.0.1';
 */

    const ip = await getClientIp(req);
    const isValid = await verifyTurnstileToken(token, ip);

    if (!isValid) {
      return NextResponse.json(
        { error: 'CAPTCHA verification failed' },
        { status: 403 }
      );
    }

    // Set a cookie that exempts the user from the page rate-limit check
    // for the next 10 minutes.
    const response = NextResponse.json({ success: true });
    response.cookies.set('cf_cleared', 'verified', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 600, // 10 minutes
      path: '/',
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: 'Something went wrong' },
      { status: 500 }
    );
  }
}