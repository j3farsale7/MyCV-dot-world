// src/app/api/admin/default-resume/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { isAdmin } from '@/lib/adminAuth';
import {
  /* getDefaultResumeFromDb, */
  updateDefaultResumeInDb,
  clearDefaultResumeInDb,
} from '@/lib/siteContent';
import {
  getDefaultResumeSource,
  invalidateDefaultResumeCache,
  loadDefaultResumeDocument,
} from '@/lib/defaultResumeLoader';
import { getResumeForOwner } from '@/lib/resumes';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function stripOwnerFields(resume: ResumeDocument): ResumeDocument {
  return {
    id: 'local-resume-draft',
    schemaVersion: resume.schemaVersion,
    title: resume.title,
    sections: resume.sections,
    createdAt: resume.createdAt,
    updatedAt: resume.updatedAt,
  };
}

export async function GET() {
  if (!(await isAdmin())) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const resume = await loadDefaultResumeDocument();
  const source = await getDefaultResumeSource();
  return NextResponse.json({ resume, source });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdmin())) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  let body: { resumeId?: string; resume?: ResumeDocument };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, error: 'Invalid JSON' }, { status: 400 });
  }

  // Option 1: Copy from admin's own resume
  if (body.resumeId) {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    const ownerResume = await getResumeForOwner(session.user.id, body.resumeId);
    if (!ownerResume) {
      return NextResponse.json({ success: false, error: 'Resume not found' }, { status: 404 });
    }
    const cleanResume = stripOwnerFields(ownerResume);
    await updateDefaultResumeInDb(cleanResume);
    invalidateDefaultResumeCache();
    return NextResponse.json({ success: true, resume: cleanResume });
  }

  // Option 2: Direct JSON
  if (body.resume) {
    const resume = body.resume;
    if (!resume.title || !Array.isArray(resume.sections)) {
      return NextResponse.json(
        { success: false, error: 'Resume must have a title and sections array' },
        { status: 400 }
      );
    }
    const cleanResume = stripOwnerFields(resume);
    await updateDefaultResumeInDb(cleanResume);
    invalidateDefaultResumeCache();
    return NextResponse.json({ success: true, resume: cleanResume });
  }

  return NextResponse.json(
    { success: false, error: 'Provide either resumeId or resume' },
    { status: 400 }
  );
}

export async function DELETE() {
  if (!(await isAdmin())) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  await clearDefaultResumeInDb();
  invalidateDefaultResumeCache();
  const resume = await loadDefaultResumeDocument();
  const source = await getDefaultResumeSource();
  return NextResponse.json({ success: true, resume, source });
}