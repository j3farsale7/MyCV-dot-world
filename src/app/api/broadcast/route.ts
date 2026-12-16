import { NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/mongodb';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const db = await getMongoDb();
  const messages = await db.collection('broadcastMessages')
    .find({ active: true })
    .sort({ createdAt: 1 })
    .toArray();
  return NextResponse.json({
    messages: messages.map(m => ({ id: m._id.toString(), content: m.content })),
  });
}