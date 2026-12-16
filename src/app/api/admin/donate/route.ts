// src/app/api/admin/donate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { getSiteContent, updateDonateCards } from '@/lib/siteContent';
import type { DonateCard } from '@/lib/siteContent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_DATA_URL_PREFIXES = [
  'data:image/png;base64,',
  'data:image/jpeg;base64,',
  'data:image/jpg;base64,',
  'data:image/gif;base64,',
  'data:image/webp;base64,',
];

function validateDonateCards(cards: unknown): cards is DonateCard[] {
  if (!Array.isArray(cards)) return false;
  if (cards.length > 50) return false; // Max 50 cards

  for (const card of cards) {
    if (!card || typeof card !== 'object') return false;
    const c = card as Record<string, unknown>;

    if (typeof c.id !== 'string' || c.id.length > 100) return false;
    if (typeof c.title !== 'string' || c.title.length > 200) return false;
    if (typeof c.network !== 'string' || c.network.length > 20) return false;
    if (typeof c.walletAddress !== 'string' || c.walletAddress.length > 500) return false;
    if (typeof c.active !== 'boolean') return false;

    // Validate QR code URL if present
    if (c.qrCodeUrl && typeof c.qrCodeUrl === 'string') {
      const qrValue = c.qrCodeUrl;
      if (qrValue.length > MAX_IMAGE_SIZE * 1.5) return false;
      const isValidPrefix = ALLOWED_DATA_URL_PREFIXES.some(prefix =>
        qrValue.startsWith(prefix)
      );
      if (!isValidPrefix && qrValue !== '') return false;
    }

    if (c.description && typeof c.description !== 'string') return false;
    if (typeof c.description === 'string' && c.description.length > 1000) return false;
  }

  return true;
}

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const content = await getSiteContent();
  return NextResponse.json({ cards: content.donateCards });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });

  let body: { cards?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (!validateDonateCards(body.cards)) {
    return NextResponse.json(
      { error: 'Invalid card data. Images must be PNG/JPEG/GIF/WebP, max 2 MB each.' },
      { status: 400 }
    );
  }

  await updateDonateCards(body.cards);
  return NextResponse.json({ success: true });
}