// src/lib/sessionTracker.ts
import { getMongoDb } from './mongodb';
import type { Collection } from 'mongodb';
import { createHash } from 'node:crypto';

type ActiveSession = {
  sessionId: string;
  ip: string;
  country: string | null;
  userEmail: string | null;
  userId: string | null;
  userAgent: string;
  firstSeen: Date;
  lastSeen: Date;
  requestCount: number;
  paths: string[];
};

type RequestLog = {
  ip: string;
  method: string;
  path: string;
  statusCode: number;
  duration: number;
  timestamp: Date;
  userEmail: string | null;
  userAgent: string;
};

let sessionCollection: Collection<ActiveSession> | null = null;
let logCollection: Collection<RequestLog> | null = null;

async function getSessionCollection(): Promise<Collection<ActiveSession>> {
  if (!sessionCollection) {
    const db = await getMongoDb();
    sessionCollection = db.collection<ActiveSession>('activeSessions');
    await sessionCollection.createIndex(
      { lastSeen: 1 },
      { expireAfterSeconds: 300 }
    );
    await sessionCollection.createIndex({ sessionId: 1 }, { unique: true });
    await sessionCollection.createIndex({ ip: 1 });
  }
  return sessionCollection;
}

async function getLogCollection(): Promise<Collection<RequestLog>> {
  if (!logCollection) {
    const db = await getMongoDb();
    logCollection = db.collection<RequestLog>('requestLogs');
    await logCollection.createIndex(
      { timestamp: 1 },
      { expireAfterSeconds: 86400 }
    );
    await logCollection.createIndex({ ip: 1 });
  }
  return logCollection;
}

function createSessionId(ip: string, userAgent: string, userId?: string): string {
  if (userId) return `user-${userId}`;
  return `anon-${createHash('sha256').update(`${ip}-${userAgent}`).digest('hex').substring(0, 16)}`;
}

async function fetchCountry(ip: string, cfCountry?: string | null): Promise<string | null> {
  // 1. Try Cloudflare header first (free, unlimited, instant)
  if (cfCountry && cfCountry !== 'XX' && cfCountry !== 'T1') {
    return cfCountry;
  }
  // 2. Fallback to ip-api.com for local dev or non-Cloudflare setups
  try {
    if (ip === '127.0.0.1' || ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
      return 'Local';
    }
    const res = await fetch(`http://ip-api.com/json/${ip}?fields=country`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.country || null;
  } catch {
    return null;
  }
}

export async function trackRequest(params: {
  ip: string;
  method: string;
  path: string;
  statusCode: number;
  duration: number;
  userEmail?: string | null;
  userId?: string | null;
  userAgent: string;
  cfCountry?: string | null;
}): Promise<void> {
  try {
    const { ip, method, path, statusCode, duration, userEmail, userId, userAgent, cfCountry } = params;
    
    // Log the request
    const logs = await getLogCollection();
    await logs.insertOne({
      ip,
      method,
      path,
      statusCode,
      duration,
      timestamp: new Date(),
      userEmail: userEmail || null,
      userAgent,
    });

    // Update or create session
    const sessions = await getSessionCollection();
    const sessionId = createSessionId(ip, userAgent, userId || undefined);
    const existing = await sessions.findOne({ sessionId });
    
    // Shared update payload for both existing and race-condition fallback
    const updatePayload = {
      $set: {
        lastSeen: new Date(),
        // Only overwrite if we actually have the data (prevents wiping known users)
        ...(userEmail ? { userEmail } : {}),
        ...(userId ? { userId } : {}),
      },
      $inc: { requestCount: 1 },
      $addToSet: { paths: path },
    };

    if (existing) {
      // Update existing session
      await sessions.updateOne({ sessionId }, updatePayload);
    } else {
      // Create new session
      try {
        const country = await fetchCountry(ip, cfCountry);
        await sessions.insertOne({
          sessionId,
          ip,
          country,
          userEmail: userEmail || null,
          userId: userId || null,
          userAgent,
          firstSeen: new Date(),
          lastSeen: new Date(),
          requestCount: 1,
          paths: [path],
        });
      } catch (err: unknown) {
        // Check for MongoDB duplicate key error (code 11000)
        const isDuplicateKey = err && typeof err === 'object' && 'code' in err && (err as { code: number }).code === 11000;
        
        if (isDuplicateKey) {
          // RACE CONDITION CAUGHT: Another concurrent request just created this session.
          // Fallback to updating it instead of crashing.
          await sessions.updateOne({ sessionId }, updatePayload);
        } else {
          throw err; // Re-throw if it's a different kind of database error
        }
      }
    }
  } catch (error) {
    // Never break the request flow
    console.error('[SessionTracker] Error:', error);
  }
}

export async function getActiveSessions(): Promise<ActiveSession[]> {
  const sessions = await getSessionCollection();
  return sessions
    .find({})
    .sort({ lastSeen: -1 })
    .limit(100)
    .toArray();
}

export async function getRequestLogsByIp(ip?: string, limit = 200): Promise<RequestLog[]> {
  const logs = await getLogCollection();
  const query = ip ? { ip } : {};
  return logs
    .find(query)
    .sort({ timestamp: -1 })
    .limit(limit)
    .toArray();
}

export async function getAllRequestLogs(limit = 500): Promise<RequestLog[]> {
  const logs = await getLogCollection();
  return logs
    .find({})
    .sort({ timestamp: -1 })
    .limit(limit)
    .toArray();
}

/**
 * Paginated log fetch. Returns the page of logs plus a `hasMore` flag
 * so the UI can decide whether to show a "load more" sentinel.
 */
export async function getRequestLogsPaginated(
  ip: string | null,
  skip: number,
  limit: number
): Promise<{ logs: RequestLog[]; hasMore: boolean; total: number }> {
  const col = await getLogCollection();
  const query = ip ? { ip } : {};
  const [logs, total] = await Promise.all([
    col.find(query).sort({ timestamp: -1 }).skip(skip).limit(limit).toArray(),
    col.countDocuments(query),
  ]);
  return {
    logs,
    hasMore: skip + logs.length < total,
    total,
  };
}

/**
 * Deletes request logs. If `ip` is provided, only logs from that IP
 * are removed; otherwise the entire requestLogs collection is cleared.
 */
export async function clearRequestLogs(ip?: string | null): Promise<number> {
  const col = await getLogCollection();
  const query = ip ? { ip } : {};
  const result = await col.deleteMany(query);
  return result.deletedCount;
}