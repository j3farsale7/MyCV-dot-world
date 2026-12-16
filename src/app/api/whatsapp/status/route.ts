// src/app/api/whatsapp/status/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { whatsappService } from '@/lib/whatsappService';
import { getWhatsAppStatusForUser } from '@/lib/whatsappVerification';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const [serviceStatus, userStatus] = await Promise.all([
    Promise.resolve(whatsappService.getStatus()),
    getWhatsAppStatusForUser(session.user.id),
  ]);

  return NextResponse.json({
    service: {
      state: serviceStatus.state,
      phoneNumber: serviceStatus.phoneNumber,
    },
    user: userStatus,
  });
}