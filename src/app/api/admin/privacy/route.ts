// src/app/api/admin/privacy/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { getSiteContent, updatePrivacyMarkdown } from '@/lib/siteContent';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const content = await getSiteContent();
  return NextResponse.json({ privacyMarkdown: content.privacyMarkdown });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { privacyMarkdown } = await req.json();
  await updatePrivacyMarkdown(privacyMarkdown);
  return NextResponse.json({ success: true });
}