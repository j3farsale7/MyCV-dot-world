import type { Collection, ObjectId } from 'mongodb';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import {
  createResumeFromTemplate,
  getResumeTemplates,
  type ResumeTemplateDefinition,
  type ResumeTemplateExperienceLevel,
  type ResumeTemplateKey,
} from '@/components/ResumeData/templates';
import { getMongoDb } from './mongodb';

export type SavedResumeTemplateDocument = ResumeTemplateDefinition & {
  templateId: string;
  resume: ResumeDocument;
  isActive: boolean;
  source: 'local-seed' | 'admin';
  createdAt: string;
  updatedAt: string;
};

type ResumeTemplateMongoDocument = SavedResumeTemplateDocument & {
  _id?: ObjectId;
};

export type ResumeTemplateSummary = Omit<
  SavedResumeTemplateDocument,
  'resume'
>;

const RESUME_TEMPLATES_COLLECTION = 'resumeTemplates';

let indexesReady = false;

async function getResumeTemplatesCollection(): Promise<
  Collection<ResumeTemplateMongoDocument>
> {
  const db = await getMongoDb();
  const collection = db.collection<ResumeTemplateMongoDocument>(
    RESUME_TEMPLATES_COLLECTION
  );

  if (!indexesReady) {
    await collection.createIndex(
      {
        key: 1,
      },
      {
        unique: true,
      }
    );

    await collection.createIndex({
      isActive: 1,
      profession: 1,
      experienceLevel: 1,
    });

    indexesReady = true;
  }

  return collection;
}

function serializeTemplate(
  template: ResumeTemplateMongoDocument
): SavedResumeTemplateDocument {
  const serializedTemplate = {
    ...template,
  };

  delete serializedTemplate._id;

  return serializedTemplate;
}

function toTemplateSummary(
  template: SavedResumeTemplateDocument
): ResumeTemplateSummary {
  const summary: Partial<SavedResumeTemplateDocument> = {
    ...template,
  };

  delete summary.resume;

  return summary as ResumeTemplateSummary;
}

function createSeedTemplateDocument(
  template: ResumeTemplateDefinition
): SavedResumeTemplateDocument {
  const now = new Date().toISOString();

  return {
    ...template,
    templateId: template.key,
    resume: createResumeFromTemplate(template.key),
    isActive: true,
    source: 'local-seed',
    createdAt: now,
    updatedAt: now,
  };
}

export async function seedResumeTemplatesFromLocal() {
  const collection = await getResumeTemplatesCollection();
  const templates = getResumeTemplates();

  let insertedOrUpdatedCount = 0;

  for (const template of templates) {
    const seedDocument = createSeedTemplateDocument(template);

    await collection.updateOne(
      {
        key: template.key,
      },
      {
        $set: {
          title: seedDocument.title,
          profession: seedDocument.profession,
          experienceLevel: seedDocument.experienceLevel,
          description: seedDocument.description,
          tags: seedDocument.tags,
          resume: seedDocument.resume,
          isActive: true,
          source: 'local-seed',
          updatedAt: seedDocument.updatedAt,
        },
        $setOnInsert: {
          templateId: seedDocument.templateId,
          createdAt: seedDocument.createdAt,
        },
      },
      {
        upsert: true,
      }
    );

    insertedOrUpdatedCount += 1;
  }

  return {
    success: true,
    count: insertedOrUpdatedCount,
  };
}

export async function ensureResumeTemplatesSeeded() {
  const collection = await getResumeTemplatesCollection();

  const existingCount = await collection.countDocuments({
    isActive: true,
  });

  if (existingCount > 0) {
    return {
      seeded: false,
      count: existingCount,
    };
  }

  const result = await seedResumeTemplatesFromLocal();

  return {
    seeded: true,
    count: result.count,
  };
}

export async function getActiveResumeTemplateSummaries() {
  await ensureResumeTemplatesSeeded();

  const collection = await getResumeTemplatesCollection();

  const templates = await collection
    .find({
      isActive: true,
    })
    .sort({
      profession: 1,
      experienceLevel: 1,
      title: 1,
    })
    .toArray();

  return templates.map((template) =>
    toTemplateSummary(serializeTemplate(template))
  );
}

export async function getActiveResumeTemplateByKey(
  templateKey?: string | null
) {
  if (!templateKey) {
    return null;
  }

  await ensureResumeTemplatesSeeded();

  const collection = await getResumeTemplatesCollection();

  const template = await collection.findOne({
    key: templateKey as ResumeTemplateKey,
    isActive: true,
  });

  if (!template) {
    return null;
  }

  return serializeTemplate(template);
}

export async function createResumeDocumentFromTemplate(
  templateKey?: string | null
) {
  const template = await getActiveResumeTemplateByKey(templateKey);

  if (!template) {
    return createResumeFromTemplate(null);
  }

  return {
    ...template.resume,
    id: 'local-resume-draft',
    title: template.title,
    updatedAt: new Date().toISOString(),
  };
}

export async function getTemplateExperienceLevels() {
  const templates = await getActiveResumeTemplateSummaries();

  const levels = new Set<ResumeTemplateExperienceLevel>();

  for (const template of templates) {
    levels.add(template.experienceLevel);
  }

  return Array.from(levels);
}