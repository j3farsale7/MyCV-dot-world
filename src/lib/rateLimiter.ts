// src/lib/rateLimiter.ts
import { getMongoDb } from './mongodb';
import { logAndNotifyAlert } from './alertEmail';

type RateLimitEntry = {
  key: string;
  count: number;
  firstAttempt: number;
  expiresAt: Date;
};

export type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
};

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const db = await getMongoDb();
  const collection = db.collection<RateLimitEntry>('rateLimits');

  if (!collection.indexes || true) {
    await collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  }

  const now = Date.now();
  const entry = await collection.findOne({ key });

  if (!entry || now > entry.firstAttempt + windowMs) {
    await collection.replaceOne(
      { key },
      {
        key,
        count: 1,
        firstAttempt: now,
        expiresAt: new Date(now + windowMs),
      },
      { upsert: true }
    );
    return { allowed: true, remaining: limit - 1, resetAt: now + windowMs };
  }

  if (entry.count >= limit) {
    if (entry.count === limit) {
      await logAndNotifyAlert('rate-limit', key, `Rate limit exceeded: ${limit} requests in ${windowMs}ms`);
    }
    return { allowed: false, remaining: 0, resetAt: entry.firstAttempt + windowMs };
  }

  await collection.updateOne(
    { key },
    { $inc: { count: 1 } }
  );

  return { allowed: true, remaining: limit - entry.count - 1, resetAt: entry.firstAttempt + windowMs };
}