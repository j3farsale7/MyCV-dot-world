import { NextRequest, NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';

export async function GET(req: NextRequest) {
  if (!(await isAdmin())) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const url = new URL(req.url);
  const ip = url.searchParams.get('ip');
  if (!ip) {
    return NextResponse.json({ error: 'Missing IP parameter' }, { status: 400 });
  }
  try {
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=status,country,city,regionName,lat,lon`);
    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    // ignore fetch errors
    return NextResponse.json({ error: 'Failed to fetch location' }, { status: 500 });
  }
}