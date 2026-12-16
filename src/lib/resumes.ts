// src/lib/resumes.ts
import { randomBytes } from 'crypto';
import { createResumeDocumentFromTemplate } from './resumeTemplates';
import type { Collection, ObjectId } from 'mongodb';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import {
  createPrivateShareToken,
  normalizePublicIdentifierForLookup,
  normalizePublicIdentifierSelection,
  type PublicIdentifierSelection,
  type PublicIdentifierType,
} from './shareIdentifiers';
import { getMongoDb } from './mongodb';
import { loadDefaultResumeDocument } from './defaultResumeLoader';

export type SavedResumeListItem = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  privateShareEnabled: boolean;
  privateShareToken: string | null;
  publicShareEnabled: boolean;
  publicIdentifier: string | null;
  publicIdentifierType: PublicIdentifierType | null;
  isDefaultTemplate?: boolean;
};

export type ResumeSaveHistoryEntry = {
  id: string;
  savedAt: string;
  title: string;
  schemaVersion: ResumeDocument['schemaVersion'];
  sections: ResumeDocument['sections'];
};

export type SavedResumeDocument = ResumeDocument & {
  ownerId: string;
  privateShareEnabled: boolean;
  privateShareToken: string | null;
  privateShareCreatedAt: string | null;
  publicShareEnabled: boolean;
  publicIdentifier: string | null;
  publicIdentifierType: PublicIdentifierType | null;
  publicCreatedAt: string | null;
  isPublic?: boolean;
  publicSlug?: string | null;
  saveHistory: ResumeSaveHistoryEntry[];
  createdAt: string;
  updatedAt: string;
  isDefaultTemplate?: boolean;
};

type ResumeMongoDocument = SavedResumeDocument & {
  _id?: ObjectId;
};

const RESUMES_COLLECTION = 'resumes';
const MAX_SAVE_HISTORY_ENTRIES = 7;
let indexesReady = false;

async function getResumeCollection(): Promise<Collection<ResumeMongoDocument>> {
  const db = await getMongoDb();
  const collection = db.collection<ResumeMongoDocument>(RESUMES_COLLECTION);
  if (!indexesReady) {
    await collection.dropIndex('publicSlug_1').catch(() => undefined);
    await collection.createIndex({ ownerId: 1, id: 1 }, { unique: true });
    await collection.createIndex(
      { publicIdentifier: 1 },
      { unique: true, partialFilterExpression: { publicIdentifier: { $type: 'string' } } }
    );
    await collection.createIndex(
      { privateShareToken: 1 },
      { unique: true, partialFilterExpression: { privateShareToken: { $type: 'string' } } }
    );
    indexesReady = true;
  }
  return collection;
}

function createResumeId() {
  return `resume-${randomBytes(8).toString('hex')}`;
}

function createSaveHistoryId() {
  return `save-${randomBytes(8).toString('hex')}`;
}

function createSaveHistoryEntry(resume: ResumeDocument, savedAt: string): ResumeSaveHistoryEntry {
  return {
    id: createSaveHistoryId(),
    savedAt,
    title: resume.title,
    schemaVersion: resume.schemaVersion,
    sections: resume.sections,
  };
}

function addSaveHistoryEntry(
  existingHistory: ResumeSaveHistoryEntry[] | undefined,
  nextEntry: ResumeSaveHistoryEntry
) {
  return [nextEntry, ...(existingHistory ?? [])].slice(0, MAX_SAVE_HISTORY_ENTRIES);
}

function applyCompatibilityFields(
  document: Omit<SavedResumeDocument, 'isPublic' | 'publicSlug'>
): SavedResumeDocument {
  return {
    ...document,
    isPublic: document.publicShareEnabled,
    publicSlug: document.publicIdentifier,
    isDefaultTemplate: document.isDefaultTemplate ?? false,
  };
}

function serializeResumeDocument(document: ResumeMongoDocument): SavedResumeDocument {
  const serializedDocument = { ...document };
  delete serializedDocument._id;
  const {
    isPublic,
    publicSlug,
    publicShareEnabled,
    publicIdentifier,
    publicIdentifierType,
    publicCreatedAt,
    privateShareEnabled,
    privateShareToken,
    privateShareCreatedAt,
    saveHistory,
    ...resume
  } = serializedDocument;

  return applyCompatibilityFields({
    ...resume,
    privateShareEnabled: privateShareEnabled ?? false,
    privateShareToken: privateShareToken ?? null,
    privateShareCreatedAt: privateShareCreatedAt ?? null,
    publicShareEnabled: publicShareEnabled ?? isPublic ?? false,
    publicIdentifier: publicIdentifier ?? publicSlug ?? null,
    publicIdentifierType:
      publicIdentifierType ?? (publicIdentifier || publicSlug ? 'generatedName' : null),
    publicCreatedAt:
      publicCreatedAt ?? (publicShareEnabled || isPublic ? resume.updatedAt ?? null : null),
    saveHistory: saveHistory ?? [],
  });
}

async function createUniquePrivateShareToken(collection: Collection<ResumeMongoDocument>) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const privateShareToken = createPrivateShareToken();
    const existingResume = await collection.findOne({ privateShareToken });
    if (!existingResume) return privateShareToken;
  }
  throw new Error('Could not create a unique private share token.');
}

async function ensurePublicIdentifierIsUnique({
  collection,
  publicIdentifier,
  ownerId,
  resumeId,
}: {
  collection: Collection<ResumeMongoDocument>;
  publicIdentifier: string;
  ownerId: string;
  resumeId: string;
}) {
  const existingResume = await collection.findOne({ publicIdentifier });
  if (existingResume && (existingResume.ownerId !== ownerId || existingResume.id !== resumeId)) {
    throw new Error('This public URL is already taken.');
  }
}

async function createUniqueGeneratedPublicIdentifier({
  collection,
  ownerId,
  resumeId,
  selection,
}: {
  collection: Collection<ResumeMongoDocument>;
  ownerId: string;
  resumeId: string;
  selection: Extract<PublicIdentifierSelection, { type: 'generatedName' }>;
}) {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const normalized = normalizePublicIdentifierSelection(selection);
    const existingResume = await collection.findOne({
      publicIdentifier: normalized.publicIdentifier,
    });
    if (!existingResume || (existingResume.ownerId === ownerId && existingResume.id === resumeId)) {
      return normalized;
    }
  }
  throw new Error('Could not create a unique generated public URL.');
}

async function createInitialSavedResumeDocument({
  ownerId,
  resumeId,
}: {
  ownerId: string;
  resumeId: string;
}): Promise<SavedResumeDocument> {
  const now = new Date().toISOString();
  const defaultResume = await loadDefaultResumeDocument();
  return applyCompatibilityFields({
    ...defaultResume,
    id: resumeId,
    ownerId,
    privateShareEnabled: false,
    privateShareToken: null,
    privateShareCreatedAt: null,
    publicShareEnabled: false,
    publicIdentifier: null,
    publicIdentifierType: null,
    publicCreatedAt: null,
    saveHistory: [],
    createdAt: now,
    updatedAt: now,
  });
}

export async function getResumeForOwner(ownerId: string, resumeId = 'local-resume-draft') {
  const collection = await getResumeCollection();
  // STRICT STRING MATCHING FIX
  const resume = await collection.findOne({
    ownerId: String(ownerId),
    id: String(resumeId),
  });
  if (!resume) return null;
  return serializeResumeDocument(resume);
}

export async function ensureResumeForOwner(ownerId: string, resumeId = 'local-resume-draft') {
  const existingResume = await getResumeForOwner(ownerId, resumeId);
  if (existingResume) return existingResume;
  const collection = await getResumeCollection();
  const initialDocument = await createInitialSavedResumeDocument({ ownerId, resumeId });
  await collection.insertOne(initialDocument);
  return initialDocument;
}

export async function saveResumeForOwner(ownerId: string, resume: ResumeDocument) {
  const collection = await getResumeCollection();
  const now = new Date().toISOString();
  const existingResume = await collection.findOne({ ownerId, id: resume.id });
  const existingSerializedResume = existingResume ? serializeResumeDocument(existingResume) : null;
  const nextSaveHistoryEntry = createSaveHistoryEntry(resume, now);

  const documentToSave: ResumeMongoDocument = applyCompatibilityFields({
    ...resume,
    ownerId,
    privateShareEnabled: existingSerializedResume?.privateShareEnabled ?? false,
    privateShareToken: existingSerializedResume?.privateShareToken ?? null,
    privateShareCreatedAt: existingSerializedResume?.privateShareCreatedAt ?? null,
    publicShareEnabled: existingSerializedResume?.publicShareEnabled ?? false,
    publicIdentifier: existingSerializedResume?.publicIdentifier ?? null,
    publicIdentifierType: existingSerializedResume?.publicIdentifierType ?? null,
    publicCreatedAt: existingSerializedResume?.publicCreatedAt ?? null,
    saveHistory: addSaveHistoryEntry(existingSerializedResume?.saveHistory, nextSaveHistoryEntry),
    createdAt: existingSerializedResume?.createdAt ?? resume.createdAt ?? now,
    updatedAt: now,
  });

  if (existingResume) {
    await collection.replaceOne({ ownerId, id: resume.id }, documentToSave);
  } else {
    await collection.insertOne(documentToSave);
  }
  return serializeResumeDocument(documentToSave);
}

export async function enablePrivateShareForOwner(ownerId: string, resumeId: string) {
  const collection = await getResumeCollection();
  const existingResume = await collection.findOne({ ownerId, id: resumeId });
  if (!existingResume) return null;
  const serializedResume = serializeResumeDocument(existingResume);
  const now = new Date().toISOString();
  const privateShareToken =
    serializedResume.privateShareToken ?? (await createUniquePrivateShareToken(collection));

  const updatedResume = await collection.findOneAndUpdate(
    { ownerId, id: resumeId },
    {
      $set: {
        privateShareEnabled: true,
        privateShareToken,
        privateShareCreatedAt: serializedResume.privateShareCreatedAt ?? now,
        updatedAt: now,
      },
    },
    { returnDocument: 'after' }
  );
  if (!updatedResume) return null;
  return serializeResumeDocument(updatedResume);
}

export async function disablePrivateShareForOwner(ownerId: string, resumeId: string) {
  const collection = await getResumeCollection();
  const updatedResume = await collection.findOneAndUpdate(
    { ownerId, id: resumeId },
    { $set: { privateShareEnabled: false, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after' }
  );
  if (!updatedResume) return null;
  return serializeResumeDocument(updatedResume);
}

export async function publishPublicResumeForOwner({
  ownerId,
  resumeId,
  selection,
}: {
  ownerId: string;
  resumeId: string;
  selection: PublicIdentifierSelection;
}) {
  const collection = await getResumeCollection();
  const existingResume = await collection.findOne({ ownerId, id: resumeId });
  if (!existingResume) return null;

  const normalized =
    selection.type === 'generatedName'
      ? await createUniqueGeneratedPublicIdentifier({ collection, ownerId, resumeId, selection })
      : normalizePublicIdentifierSelection(selection);

  await ensurePublicIdentifierIsUnique({
    collection,
    ownerId,
    resumeId,
    publicIdentifier: normalized.publicIdentifier,
  });

  const now = new Date().toISOString();
  const updatedResume = await collection.findOneAndUpdate(
    { ownerId, id: resumeId },
    {
      $set: {
        publicShareEnabled: true,
        publicIdentifier: normalized.publicIdentifier,
        publicIdentifierType: normalized.publicIdentifierType,
        publicCreatedAt: now,
        isPublic: true,
        publicSlug: normalized.publicIdentifier,
        updatedAt: now,
      },
    },
    { returnDocument: 'after' }
  );
  if (!updatedResume) return null;
  return serializeResumeDocument(updatedResume);
}

export async function unpublishPublicResumeForOwner(ownerId: string, resumeId: string) {
  const collection = await getResumeCollection();
  const updatedResume = await collection.findOneAndUpdate(
    { ownerId, id: resumeId },
    { $set: { publicShareEnabled: false, isPublic: false, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after' }
  );
  if (!updatedResume) return null;
  return serializeResumeDocument(updatedResume);
}

export async function setResumePublicStatus(ownerId: string, resumeId: string, isPublic: boolean) {
  if (!isPublic) return unpublishPublicResumeForOwner(ownerId, resumeId);
  const resume = await getResumeForOwner(ownerId, resumeId);
  if (!resume) return null;
  const titleParts = resume.title.trim().split(/\s+/);
  return publishPublicResumeForOwner({
    ownerId,
    resumeId,
    selection: {
      type: 'generatedName',
      firstName: titleParts[0] ?? 'resume',
      lastName: titleParts.slice(1).join(' '),
    },
  });
}

export async function getPublicResumeByIdentifier(publicIdentifier: string) {
  const collection = await getResumeCollection();
  const normalizedIdentifier = normalizePublicIdentifierForLookup(publicIdentifier);
  const resume = await collection.findOne({
    publicIdentifier: normalizedIdentifier,
    publicShareEnabled: true,
  });
  if (!resume) return null;
  return serializeResumeDocument(resume);
}

export async function getPublicResumeBySlug(publicSlug: string) {
  return getPublicResumeByIdentifier(publicSlug);
}

export async function getPrivateResumeByToken(privateShareToken: string) {
  const collection = await getResumeCollection();
  const resume = await collection.findOne({
    privateShareToken,
    privateShareEnabled: true,
  });
  if (!resume) return null;
  return serializeResumeDocument(resume);
}

export async function getResumeSummariesForOwner(ownerId: string) {
  const collection = await getResumeCollection();
  const resumes = await collection
    .find({ ownerId })
    .sort({ updatedAt: -1, createdAt: -1 })
    .toArray();

  return resumes.map((resume): SavedResumeListItem => {
    const serializedResume = serializeResumeDocument(resume);
    return {
      id: serializedResume.id,
      title: serializedResume.title,
      createdAt: serializedResume.createdAt,
      updatedAt: serializedResume.updatedAt,
      privateShareEnabled: serializedResume.privateShareEnabled,
      privateShareToken: serializedResume.privateShareToken,
      publicShareEnabled: serializedResume.publicShareEnabled,
      publicIdentifier: serializedResume.publicIdentifier,
      publicIdentifierType: serializedResume.publicIdentifierType,
      isDefaultTemplate: serializedResume.isDefaultTemplate ?? false,
    };
  });
}

export async function createBlankResumeForOwner({
  ownerId,
  title,
}: {
  ownerId: string;
  title?: string | null;
}) {
  const collection = await getResumeCollection();
  const now = new Date().toISOString();
  const minimalResume = {
    id: '',
    schemaVersion: 2 as const,
    title: 'Untitled Resume',
    createdAt: now,
    updatedAt: now,
    sections: [
      {
        id: 'identity',
        type: 'identity' as const,
        title: 'Identity',
        visible: true,
        fixed: true,
        blocks: [
          {
            id: 'identity-main-block',
            type: 'identityBlock' as const,
            rows: [
              { id: 'identity-name', type: 'nameRow' as const, prefix: '', firstName: 'Your', middleName: '', lastName: 'Name', showMiddleName: false },
              { id: 'identity-age', type: 'ageRow' as const, age: '', visible: false },
              { id: 'identity-contact', type: 'contactRow' as const, city: '', state: '', country: '', phone: '', email: '', links: [] },
              { id: 'identity-photo', type: 'photoRow' as const, src: null, size: 'mini' as const },
            ],
          },
        ],
      },
    ],
  };

  const resumeTitle = title?.trim() || 'Untitled Resume';
  const newResume = applyCompatibilityFields({
    ...minimalResume,
    id: createResumeId(),
    title: resumeTitle,
    ownerId,
    privateShareEnabled: false,
    privateShareToken: null,
    privateShareCreatedAt: null,
    publicShareEnabled: false,
    publicIdentifier: null,
    publicIdentifierType: null,
    publicCreatedAt: null,
    saveHistory: [],
    createdAt: now,
    updatedAt: now,
    isDefaultTemplate: true,
  });

  await collection.insertOne(newResume);
  return serializeResumeDocument(newResume);
}

export async function createResumeForOwnerFromDocument({
  ownerId,
  resume,
  title,
}: {
  ownerId: string;
  resume: ResumeDocument;
  title?: string | null;
}) {
  const collection = await getResumeCollection();
  const now = new Date().toISOString();
  const newResume = applyCompatibilityFields({
    ...resume,
    id: createResumeId(),
    title: title?.trim() || resume.title || 'Untitled Resume',
    ownerId,
    privateShareEnabled: false,
    privateShareToken: null,
    privateShareCreatedAt: null,
    publicShareEnabled: false,
    publicIdentifier: null,
    publicIdentifierType: null,
    publicCreatedAt: null,
    saveHistory: [],
    createdAt: now,
    updatedAt: now,
    isDefaultTemplate: false,
  });

  await collection.insertOne(newResume);
  return serializeResumeDocument(newResume);
}

export async function createResumeForOwnerFromTemplate({
  ownerId,
  templateKey,
}: {
  ownerId: string;
  templateKey: string;
}) {
  const templateResume = await createResumeDocumentFromTemplate(templateKey);
  return createResumeForOwnerFromDocument({
    ownerId,
    resume: templateResume,
    title: templateResume.title,
  });
}

export async function duplicateResumeForOwner({
  ownerId,
  resumeId,
}: {
  ownerId: string;
  resumeId: string;
}) {
  const existingResume = await getResumeForOwner(ownerId, resumeId);
  if (!existingResume) return null;
  return createResumeForOwnerFromDocument({
    ownerId,
    resume: { ...existingResume, title: `${existingResume.title || 'Resume'} Copy` },
    title: `${existingResume.title || 'Resume'} Copy`,
  });
}

export async function renameResumeForOwner({
  ownerId,
  resumeId,
  title,
}: {
  ownerId: string;
  resumeId: string;
  title: string;
}) {
  const nextTitle = title.trim();
  if (!nextTitle) throw new Error('Resume title cannot be empty.');
  const collection = await getResumeCollection();
  const updatedResume = await collection.findOneAndUpdate(
    { ownerId, id: resumeId },
    { $set: { title: nextTitle, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after' }
  );
  if (!updatedResume) return null;
  return serializeResumeDocument(updatedResume);
}

export async function deleteResumeForOwner({
  ownerId,
  resumeId,
}: {
  ownerId: string;
  resumeId: string;
}) {
  const collection = await getResumeCollection();
  const resumeCount = await collection.countDocuments({ ownerId });
  if (resumeCount <= 1) throw new Error('You must keep at least one resume.');
  const result = await collection.deleteOne({ ownerId, id: resumeId });
  return result.deletedCount === 1;
}