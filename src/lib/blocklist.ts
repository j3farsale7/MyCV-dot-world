// src/lib/blocklist.ts
import { ObjectId, type Collection } from 'mongodb';
import { getMongoDb } from './mongodb';

export type BlocklistType = 'ip' | 'user' | 'email';

export type BlocklistEntry = {
  id: string;
  type: BlocklistType;
  value: string;
  reason: string;
  createdAt: string;
  isActive: boolean;
};

// Internal type that accepts both old and new schemas from MongoDB
type RawBlocklistDocument = {
  _id?: ObjectId;
  type: string;
  value: string;
  reason?: string;
  createdAt?: string;
  blockedAt?: string; // legacy field from old blocklist.ts
  isActive?: boolean;
};

type BlocklistCache = {
  ips: Set<string>;
  emails: Set<string>;
  users: Set<string>;
};

let cache: BlocklistCache | null = null;
let cacheTime = 0;
const CACHE_TTL_MS = 15_000;

async function getCollection(): Promise<Collection<RawBlocklistDocument>> {
  const db = await getMongoDb();
  return db.collection<RawBlocklistDocument>('blocklist');
}

function normalizeEntry(doc: RawBlocklistDocument): BlocklistEntry {
  return {
    id: doc._id?.toString() || '',
    type: (doc.type as BlocklistType) || 'ip',
    value: doc.value,
    reason: doc.reason ?? '',
    createdAt:
      doc.createdAt ??
      doc.blockedAt ??
      new Date().toISOString(),
    isActive: doc.isActive !== false, // treat undefined as active (legacy)
  };
}

async function refreshCache(): Promise<BlocklistCache> {
  const now = Date.now();
  if (cache && now - cacheTime < CACHE_TTL_MS) return cache;

  try {
    const collection = await getCollection();
    // Include entries where isActive is true OR where it doesn't exist (legacy)
    const entries = await collection
      .find({
        $or: [{ isActive: true }, { isActive: { $exists: false } }],
      })
      .toArray();

    cache = {
      ips: new Set(
        entries
          .filter((e) => e.type === 'ip')
          .map((e) => e.value)
      ),
      emails: new Set(
        entries
          .filter((e) => e.type === 'email')
          .map((e) => e.value.toLowerCase())
      ),
      users: new Set(
        entries
          .filter((e) => e.type === 'user')
          .map((e) => e.value)
      ),
    };
    cacheTime = now;
  } catch (error) {
    console.error('[Blocklist] Failed to refresh cache:', error);
    if (!cache) {
      cache = { ips: new Set(), emails: new Set(), users: new Set() };
    }
  }

  return cache;
}

export function invalidateBlocklistCache(): void {
  cache = null;
  cacheTime = 0;
}

export async function isBlocked(
  value: string,
  type: BlocklistType
): Promise<boolean> {
  try {
    const cached = await refreshCache();
    switch (type) {
      case 'ip':
        return cached.ips.has(value);
      case 'email':
        return cached.emails.has(value.toLowerCase());
      case 'user':
        return cached.users.has(value);
    }
  } catch {
    return false;
  }
}

export async function isIpBlocked(ip: string): Promise<boolean> {
  return isBlocked(ip, 'ip');
}

export async function isEmailBlocked(email: string): Promise<boolean> {
  return isBlocked(email, 'email');
}

export async function isUserBlocked(userId: string): Promise<boolean> {
  return isBlocked(userId, 'user');
}

export async function addToBlocklist(
  type: BlocklistType,
  value: string,
  reason?: string
): Promise<void> {


  const normalizedCheck = value.trim().toLowerCase();
  const forbiddenValues = ['127.0.0.1', 'localhost', '::1', '0.0.0.0'];
  
  if (type === 'ip') {
    if (
      forbiddenValues.includes(normalizedCheck) ||
      normalizedCheck.startsWith('192.168.') ||
      normalizedCheck.startsWith('10.') ||
      normalizedCheck.startsWith('172.')
    ) {
      console.warn(`[Blocklist] 🛑 BLOCKED ATTEMPT to ban internal IP: ${value}`);
      return; // Silently reject the block attempt
    }
  }

  const collection = await getCollection();
  const normalizedValue =
    type === 'email' ? value.trim().toLowerCase() : value.trim();

  if (!normalizedValue) return;

  await collection.updateOne(
    { type, value: normalizedValue },
    {
      $set: {
        type,
        value: normalizedValue,
        reason: reason || '',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    },
    { upsert: true }
  );

  invalidateBlocklistCache();
}

export async function removeFromBlocklist(
  type: BlocklistType,
  value: string
): Promise<void> {
  const collection = await getCollection();
  const normalizedValue =
    type === 'email' ? value.trim().toLowerCase() : value.trim();

  await collection.updateOne(
    { type, value: normalizedValue },
    { $set: { isActive: false } }
  );

  invalidateBlocklistCache();
}

export async function deleteBlocklistEntry(id: string): Promise<void> {
  const collection = await getCollection();
  await collection.updateOne(
    { _id: new ObjectId(id) },
    { $set: { isActive: false } }
  );

  invalidateBlocklistCache();
}

export async function getBlocklistEntries(): Promise<BlocklistEntry[]> {
  const collection = await getCollection();
  const raw = await collection.find({}).sort({ createdAt: -1 }).toArray();
  return raw.map(normalizeEntry);
}