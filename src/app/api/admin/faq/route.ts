// src/app/api/admin/faq/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { getSiteContent, updateFaqMarkdown } from '@/lib/siteContent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const content = await getSiteContent();
  return NextResponse.json({ faqMarkdown: content.faqMarkdown });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { faqMarkdown } = await req.json();
  await updateFaqMarkdown(faqMarkdown);
  return NextResponse.json({ success: true });
}