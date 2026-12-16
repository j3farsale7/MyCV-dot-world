import { NextRequest, NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/mongodb';
import { isAdmin } from '@/lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const db = await getMongoDb();
  const messages = await db.collection('broadcastMessages').find().sort({ createdAt: -1 }).toArray();
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { content } = await req.json();
  if (!content || typeof content !== 'string') {
    return NextResponse.json({ error: 'Content is required' }, { status: 400 });
  }
  const db = await getMongoDb();
  const now = new Date().toISOString();
  const result = await db.collection('broadcastMessages').insertOne({
    content,
    active: true,
    createdAt: now,
    updatedAt: now,
  });
  return NextResponse.json({ success: true, id: result.insertedId.toString() });
}