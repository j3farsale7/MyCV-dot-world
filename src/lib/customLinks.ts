// src/lib/customLinks.ts
import { getMongoDb } from './mongodb';
import type { Collection, ObjectId } from 'mongodb';
import { normalizeAdminCustomIdentifier } from './shareIdentifiers';

export type CustomPublicLink = {
  _id?: ObjectId;
  id: string;
  slug: string;
  resumeId: string;
  createdById: string;
  createdAt: string;
};

let indexesReady = false;

async function getLinksCollection(): Promise<Collection<CustomPublicLink>> {
  const db = await getMongoDb();
  const collection = db.collection<CustomPublicLink>('customPublicLinks');
  if (!indexesReady) {
    await collection.createIndex({ slug: 1 }, { unique: true });
    await collection.createIndex({ resumeId: 1 });
    indexesReady = true;
  }
  return collection;
}

export async function createCustomLink(slug: string, resumeId: string, createdById: string) {
  const collection = await getLinksCollection();
  const normalizedSlug = normalizeAdminCustomIdentifier(slug);
  
  await collection.insertOne({
    id: `link-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    slug: normalizedSlug,
    resumeId,
    createdById,
    createdAt: new Date().toISOString(),
  });
  return normalizedSlug;
}

export async function deleteCustomLink(slug: string) {
  const collection = await getLinksCollection();
  const normalizedSlug = normalizeAdminCustomIdentifier(slug);
  await collection.deleteOne({ slug: normalizedSlug });
}

export async function getCustomLinks() {
  const collection = await getLinksCollection();
  return collection.find().sort({ createdAt: -1 }).toArray();
}

export async function resolveCustomLink(slug: string): Promise<string | null> {
  const collection = await getLinksCollection();
  const link = await collection.findOne({ slug });
  return link ? link.resumeId : null;
}