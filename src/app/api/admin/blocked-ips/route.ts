// src/app/api/admin/blocked-ips/route.ts
import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import { getBlockedIps } from '@/lib/ipBlocklist';

export async function GET() {
  if (!(await isAdmin())) return new NextResponse('Unauthorized', { status: 401 });
  const ips = await getBlockedIps();
  return NextResponse.json({ ips });
}