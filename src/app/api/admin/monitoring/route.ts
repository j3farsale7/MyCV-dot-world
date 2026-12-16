// src/app/api/admin/monitoring/route.ts
import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/adminAuth';
import {
  getActiveSessions,
  getRequestLogsPaginated,
  clearRequestLogs,
} from '@/lib/sessionTracker';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DEFAULT_PAGE_SIZE = 100;

export async function GET(request: Request) {
  if (!(await isAdmin())) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const ip = searchParams.get('ip');
  const skip = Math.max(0, Number(searchParams.get('skip') ?? '0') || 0);
  const limit = Math.min(
    Math.max(1, Number(searchParams.get('limit') ?? String(DEFAULT_PAGE_SIZE)) || DEFAULT_PAGE_SIZE),
    500
  );

  try {
    const [sessions, logPage] = await Promise.all([
      getActiveSessions(),
      getRequestLogsPaginated(ip, skip, limit),
    ]);
    return NextResponse.json({
      sessions,
      logs: logPage.logs,
      hasMore: logPage.hasMore,
      total: logPage.total,
    });
  } catch (error) {
    console.error('[Monitoring API] Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch monitoring data' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  if (!(await isAdmin())) {
    return new NextResponse('Unauthorized', { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const ip = searchParams.get('ip');

  try {
    const deletedCount = await clearRequestLogs(ip);
    return NextResponse.json({ success: true, deletedCount });
  } catch (error) {
    console.error('[Monitoring API] Clear error:', error);
    return NextResponse.json(
      { error: 'Failed to clear logs' },
      { status: 500 }
    );
  }
}