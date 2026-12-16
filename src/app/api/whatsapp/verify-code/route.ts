// src/app/api/whatsapp/verify-code/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import {
  clearWhatsAppVerification,
  verifyWhatsAppCode,
  WhatsAppVerificationError,
} from '@/lib/whatsappVerification';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: { phone?: string; code?: string; action?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Allow users to remove their verification from settings.
  if (body.action === 'clear') {
    await clearWhatsAppVerification(session.user.id);
    return NextResponse.json({ cleared: true });
  }

  if (!body.phone || !body.code) {
    return NextResponse.json(
      { error: 'Phone number and code are required.' },
      { status: 400 },
    );
  }

  try {
    await verifyWhatsAppCode({
      userId: session.user.id,
      phoneE164: body.phone,
      code: body.code,
    });
    return NextResponse.json({ verified: true });
  } catch (err) {
    if (err instanceof WhatsAppVerificationError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: 400 },
      );
    }
    console.error('[WhatsApp] verify-code unexpected error:', err);
    return NextResponse.json(
      { error: 'Something went wrong. Please try again.' },
      { status: 500 },
    );
  }
}