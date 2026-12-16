// src/app/api/admin/alerts/route.ts
import { NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/mongodb';
import { isAdmin } from '@/lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
    const db = await getMongoDb();
    const alerts = await db.collection('alerts').find({}).sort({ timestamp: -1 }).limit(50).toArray();
    return NextResponse.json({ alerts });
  } catch {
    return NextResponse.json({ error: 'Failed to fetch alerts' }, { status: 500 });
  }
}