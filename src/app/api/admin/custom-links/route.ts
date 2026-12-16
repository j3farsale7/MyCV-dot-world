// src/app/api/admin/custom-links/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { createCustomLink, deleteCustomLink, getCustomLinks } from '@/lib/customLinks';
import { isAdmin } from '@/lib/adminAuth';
import { getMongoDb } from '@/lib/mongodb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const links = await getCustomLinks();
  
  // Fetch resumes to map internal IDs back to public identifiers
  const db = await getMongoDb();
  const resumeIds = links.map(l => l.resumeId);
  const resumes = resumeIds.length > 0 
    ? await db.collection('resumes').find({ id: { $in: resumeIds } }).toArray()
    : [];
  
  const resumeMap = new Map(resumes.map(r => [r.id, r.publicIdentifier || r.publicSlug || r.id]));

  const serialized = links.map(l => ({ 
    ...l, 
    _id: l._id?.toString(),
    publicIdentifier: resumeMap.get(l.resumeId) || l.resumeId // Fallback to ID if not found
  }));
  return NextResponse.json({ links: serialized });
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { slug, publicIdentifier } = await req.json(); // Changed from resumeId

  if (!publicIdentifier) {
    return NextResponse.json({ success: false, error: 'Public identifier is required' }, { status: 400 });
  }

  const db = await getMongoDb();
  // Find the resume by its public identifier or slug
  const resumeDoc = await db.collection('resumes').findOne({
    $or: [
      { publicIdentifier: publicIdentifier },
      { publicSlug: publicIdentifier }
    ]
  });

  if (!resumeDoc) {
    return NextResponse.json({ success: false, error: 'No resume found with that public identifier.' }, { status: 404 });
  }

  try {
    // Use the internal ID (resumeDoc.id) for the database link
    const createdSlug = await createCustomLink(slug, resumeDoc.id, 'admin');
    return NextResponse.json({ success: true, slug: createdSlug });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Failed to create link';
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { slug } = await req.json();
  await deleteCustomLink(slug);
  return NextResponse.json({ success: true });
}