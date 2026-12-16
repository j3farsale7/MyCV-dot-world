// src/app/api/admin/blocklist/route.ts
import { NextResponse } from 'next/server';
import { addToBlocklist, removeFromBlocklist, getBlocklistEntries, deleteBlocklistEntry } from '@/lib/blocklist';
import { isAdmin } from '@/lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const entries = await getBlocklistEntries();
  return NextResponse.json({ entries });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { type, value, reason } = await req.json();
  if (!type || !value) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
  await addToBlocklist(type, value, reason);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  
  // FIX: Read the ID from the query string (sent by SecurityPanel.tsx)
  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  
  if (id) {
    await deleteBlocklistEntry(id);
    return NextResponse.json({ success: true });
  }
  
  // Fallback to body-based deletion just in case
  try {
    const { type, value } = await req.json();
    if (!type || !value) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    await removeFromBlocklist(type, value);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Missing ID or body' }, { status: 400 });
  }
}