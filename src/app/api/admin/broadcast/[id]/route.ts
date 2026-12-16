import { NextRequest, NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { getMongoDb } from '@/lib/mongodb';
import { isAdmin } from '@/lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { id } = await params;
  const db = await getMongoDb();
  const body = await req.json();
  const update: Record<string, unknown> = { updatedAt: new Date().toISOString() };
  if (typeof body.content === 'string') update.content = body.content;
  if (typeof body.active === 'boolean') update.active = body.active;
  await db.collection('broadcastMessages').updateOne(
    { _id: new ObjectId(id) },
    { $set: update }
  );
  return NextResponse.json({ success: true });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { id } = await params;
  const db = await getMongoDb();
  await db.collection('broadcastMessages').deleteOne({ _id: new ObjectId(id) });
  return NextResponse.json({ success: true });
}