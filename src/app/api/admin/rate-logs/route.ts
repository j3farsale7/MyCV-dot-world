import { NextResponse } from 'next/server';
import { getMongoDb } from '@/lib/mongodb';
import { isAdmin } from '@/lib/adminAuth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    if (!(await isAdmin())) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const db = await getMongoDb();

    // Query the correct collection that src/lib/rateLimiter.ts writes to
    const logs = await db
      .collection('rateLimits')
      .find({})
      .sort({ firstAttempt: -1 })
      .limit(200)
      .toArray();

    // Serialize ObjectIds for safe JSON transport
    const serialized = logs.map((log) => ({
      _id: log._id?.toString() ?? '',
      key: log.key,
      count: log.count,
      firstAttempt: log.firstAttempt,
      expiresAt: log.expiresAt,
      ip: extractIpFromKey(log.key),
    }));

    return NextResponse.json({ logs: serialized });
  } catch (error) {
    console.error('[rate-logs] Failed to fetch logs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch rate limit logs' },
      { status: 500 }
    );
  }
}

/**
 * Extracts the IP address from a rate-limit key like "export-ip:1.2.3.4"
 * or "wa-ip:1.2.3.4". Returns the raw key if no IP pattern is found.
 */
function extractIpFromKey(key: string): string {
  if (!key) return '';
  const ipMatch = key.match(/:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (ipMatch) return ipMatch[1];
  // For keys like "wa-send:userId" or "email:user@x.com", return as-is
  return key;
}