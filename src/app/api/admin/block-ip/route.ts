import { NextResponse } from 'next/server';
import { blockIp, unblockIp } from '@/lib/ipBlocklist';
import { isAdmin } from '@/lib/adminAuth';

export async function POST(req: Request) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { ip } = await req.json();
  await blockIp(ip);
  return NextResponse.json({ success: true });
}

export async function DELETE(req: Request) {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const { ip } = await req.json();
  await unblockIp(ip);
  return NextResponse.json({ success: true });
}