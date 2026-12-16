import type { Collection } from 'mongodb';
import { getMongoDb } from './mongodb';

type AuthRateLimitDocument = {
  key: string;
  count: number;
  resetAt: string;
  updatedAt: string;
};

type RateLimitOptions = {
  key: string;
  limit: number;
  windowMs: number;
};

let indexesReady = false;

async function getAuthRateLimitCollection(): Promise<
  Collection<AuthRateLimitDocument>
> {
  const db = await getMongoDb();
  const collection = db.collection<AuthRateLimitDocument>('authRateLimits');

  if (!indexesReady) {
    await collection.createIndex({ key: 1 }, { unique: true });
    await collection.createIndex(
      { resetAt: 1 },
      { expireAfterSeconds: 60 * 60 * 24 }
    );

    indexesReady = true;
  }

  return collection;
}

export class RateLimitError extends Error {
  constructor() {
    super('Too many attempts. Please wait and try again.');
    this.name = 'RateLimitError';
  }
}

export async function assertAuthRateLimit({
  key,
  limit,
  windowMs,
}: RateLimitOptions) {
  const collection = await getAuthRateLimitCollection();
  const now = new Date();
  const nowIso = now.toISOString();
  const existing = await collection.findOne({ key });

  if (!existing || new Date(existing.resetAt).getTime() <= now.getTime()) {
    await collection.updateOne(
      { key },
      {
        $set: {
          key,
          count: 1,
          resetAt: new Date(now.getTime() + windowMs).toISOString(),
          updatedAt: nowIso,
        },
      },
      { upsert: true }
    );

    return;
  }

  if (existing.count >= limit) {
    throw new RateLimitError();
  }

  await collection.updateOne(
    { key },
    {
      $inc: {
        count: 1,
      },
      $set: {
        updatedAt: nowIso,
      },
    }
  );
}
