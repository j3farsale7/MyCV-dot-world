import { NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/mongodb';
import { isAdmin } from '@/lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const db = await getMongoDb();
  const users = await db.collection('passwordUsers').find({}, { projection: { passwordHash: 0 } }).toArray();
  return NextResponse.json({ users });
}