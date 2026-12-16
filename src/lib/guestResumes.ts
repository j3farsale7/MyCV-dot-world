// src/lib/guestResumes.ts
'use server';

import { getMongoDb } from './mongodb';
import type { GuestResumeDocument, GuestResumeSaveResult } from '@/types/guest';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import type { Collection /*, ObjectId */ } from 'mongodb';
import { randomBytes } from 'crypto';

const GUEST_COLLECTION = 'guestResumes';
let indexesReady = false;

async function getGuestCollection(): Promise<Collection<GuestResumeDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<GuestResumeDocument>(GUEST_COLLECTION);

  if (!indexesReady) {
    await collection.createIndex({ deviceId: 1, id: 1 }, { unique: true });
    await collection.createIndex({ updatedAt: 1 }, { expireAfterSeconds: 86400 * 30 }); // 30 days TTL
    indexesReady = true;
  }

  return collection;
}

export async function saveGuestResume(deviceId: string, resume: ResumeDocument): Promise<GuestResumeSaveResult> {
  try {
    const collection = await getGuestCollection();
    const now = new Date().toISOString();
    const resumeId = resume.id || `guest-${randomBytes(8).toString('hex')}`;

    const document: GuestResumeDocument = {
      ...resume,
      id: resumeId,
      deviceId,
      updatedAt: now,
      createdAt: now,
    };

    await collection.replaceOne(
      { deviceId, id: resumeId },
      document,
      { upsert: true }
    );

    return { success: true, resumeId };
  } catch (error) {
    console.error('Error saving guest resume:', error);
    return { success: false, error: 'Failed to save resume.' };
  }
}

export async function getGuestResume(deviceId: string, resumeId: string): Promise<GuestResumeDocument | null> {
  try {
    const collection = await getGuestCollection();
    return collection.findOne({ deviceId, id: resumeId });
  } catch (error) {
    console.error('Error fetching guest resume:', error);
    return null;
  }
}