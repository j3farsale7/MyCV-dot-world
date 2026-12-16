// src/lib/captchaTracking.ts
import type { Collection } from 'mongodb';
import { getMongoDb } from './mongodb';

type TrackingDoc = {
  key: string;
  count: number;
  firstAttempt: number;
};

const DOWNLOAD_COLLECTION = 'downloadTracking';
const PHOTO_UPLOAD_COLLECTION = 'photoUploadTracking';

let indexesReady = false;

async function getTrackingCollection(): Promise<Collection<TrackingDoc>> {
  const db = await getMongoDb();
  const collection = db.collection<TrackingDoc>(DOWNLOAD_COLLECTION);
  if (!indexesReady) {
    await collection
      .createIndex({ firstAttempt: 1 }, { expireAfterSeconds: 90000 })
      .catch(() => {});
    await collection.createIndex({ key: 1 }, { unique: true }).catch(() => {});
    indexesReady = true;
  }
  return collection;
}

function getTodayKey(): string {
  // UTC date string like "2026-05-28"
  return new Date().toISOString().split('T')[0];
}

let photoIndexesReady = false;

async function getPhotoUploadCollection(): Promise<Collection<TrackingDoc>> {
  const db = await getMongoDb();
  const collection = db.collection<TrackingDoc>(PHOTO_UPLOAD_COLLECTION);
  if (!photoIndexesReady) {
    await collection
      .createIndex({ firstAttempt: 1 }, { expireAfterSeconds: 90000 })
      .catch(() => {});
    await collection.createIndex({ key: 1 }, { unique: true }).catch(() => {});
    photoIndexesReady = true;
  }
  return collection;
}

export async function getPhotoUploadCount(identifier: string): Promise<number> {
  const col = await getPhotoUploadCollection();
  const key = `photo:${identifier}:${getTodayKey()}`;
  const doc = await col.findOne({ key });
  return doc?.count ?? 0;
}

export async function incrementPhotoUploadCount(
  identifier: string
): Promise<void> {
  const col = await getPhotoUploadCollection();
  const key = `photo:${identifier}:${getTodayKey()}`;
  await col.updateOne(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { firstAttempt: Date.now() } },
    { upsert: true }
  );
}


/**
 * Returns how many downloads this identifier has made today.
 * @param identifier - e.g. "user:abc123" or "guest:1.2.3.4"
 */
export async function getDownloadCount(identifier: string): Promise<number> {
  const col = await getTrackingCollection();
  const key = `dl:${identifier}:${getTodayKey()}`;
  const doc = await col.findOne({ key });
  return doc?.count ?? 0;
}

/**
 * Increments the daily download counter for this identifier.
 */
export async function incrementDownloadCount(
  identifier: string
): Promise<void> {
  const col = await getTrackingCollection();
  const key = `dl:${identifier}:${getTodayKey()}`;
  await col.updateOne(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { firstAttempt: Date.now() } },
    { upsert: true }
  );
}