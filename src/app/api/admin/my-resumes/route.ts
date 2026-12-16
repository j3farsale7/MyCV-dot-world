// src/app/api/admin/my-resumes/route.ts
import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { isAdmin } from '@/lib/adminAuth';
import { getResumeSummariesForOwner } from '@/lib/resumes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse('Not authenticated', { status: 401 });
  }
  const resumes = await getResumeSummariesForOwner(session.user.id);
  return NextResponse.json({ resumes });
}