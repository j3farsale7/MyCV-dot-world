// src/app/api/whatsapp/send-code/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import {
  sendWhatsAppCode,
  WhatsAppVerificationError,
} from '@/lib/whatsappVerification';
import { getClientIp } from '@/lib/getClientIp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/* async function getClientIp(req: Request): Promise<string> {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
} */

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { phone?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!body.phone || typeof body.phone !== 'string') {
    return NextResponse.json(
      { error: 'Phone number is required.' },
      { status: 400 },
    );
  }

  try {
    await sendWhatsAppCode({
      userId: session.user.id,
      phoneE164: body.phone,
      ip: await getClientIp(req),
    });
    return NextResponse.json({ sent: true });
  } catch (err) {
    if (err instanceof WhatsAppVerificationError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 400 },
      );
    }
    console.error('[WhatsApp] send-code unexpected error:', err);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 },
    );
  }
}