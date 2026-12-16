// src/app/api/admin/terms/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { getSiteContent, updateTermsMarkdown } from '@/lib/siteContent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const content = await getSiteContent();
  return NextResponse.json({ termsMarkdown: content.termsMarkdown });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { termsMarkdown } = await req.json();
  await updateTermsMarkdown(termsMarkdown);
  return NextResponse.json({ success: true });
}