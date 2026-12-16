// src/app/api/whatsapp/qr/route.ts
import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { whatsappService } from '@/lib/whatsappService';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  // Ensure the socket is booted; if already connected this returns immediately.
  await whatsappService.ensureInitialized().catch((err) => {
    console.error('[WhatsApp] init failed:', err);
  });

  const status = whatsappService.getStatus();
  const qr = whatsappService.getQrDataUrl();

  return NextResponse.json({
    state: status.state,
    phoneNumber: status.phoneNumber,
    qrDataUrl: qr,
    qrUpdatedAt: whatsappService.getQrUpdatedAt(),
  });
}