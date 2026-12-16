import fs from 'fs';
import path from 'path';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import { createInitialResumeDocument } from '@/components/SectionBuilder/CommonSections';
import { getDefaultResumeFromDb } from './siteContent';

let cachedDefaultResume: ResumeDocument | null = null;
let cacheTime = 0;
const CACHE_TTL_MS = 15_000; // 15 seconds

export function invalidateDefaultResumeCache(): void {
  cachedDefaultResume = null;
  cacheTime = 0;
}

function loadFromFile(): ResumeDocument {
  const jsonPath = process.env.DEFAULT_RESUME_TEMPLATE_PATH;
  if (!jsonPath) {
    console.warn('DEFAULT_RESUME_TEMPLATE_PATH not set, using built-in resume');
    return createInitialResumeDocument();
  }

  try {
    const absolutePath = path.isAbsolute(jsonPath)
      ? jsonPath
      : path.join(/* turbopackIgnore: true */ process.cwd(), jsonPath);
    const fileContent = fs.readFileSync(/* turbopackIgnore: true */ absolutePath, 'utf-8');
    const template = JSON.parse(fileContent) as Partial<ResumeDocument>;
    const builtIn = createInitialResumeDocument();
    return {
      ...builtIn,
      ...template,
      id: 'local-resume-draft',
      title: template.title || 'My Resume',
      schemaVersion: template.schemaVersion || 2,
      sections: template.sections || builtIn.sections,
    };
  } catch (err) {
    console.error('Failed to load default resume from JSON, falling back to built-in', err);
    return createInitialResumeDocument();
  }
}

export async function loadDefaultResumeDocument(): Promise<ResumeDocument> {
  const now = Date.now();
  if (cachedDefaultResume && now - cacheTime < CACHE_TTL_MS) {
    return JSON.parse(JSON.stringify(cachedDefaultResume)) as ResumeDocument;
  }

  // 1. Try MongoDB first (admin-configured default)
  try {
    const dbResume = await getDefaultResumeFromDb();
    if (dbResume) {
      const resume: ResumeDocument = {
        ...dbResume,
        id: 'local-resume-draft',
      };
      cachedDefaultResume = resume;
      cacheTime = now;
      return JSON.parse(JSON.stringify(resume)) as ResumeDocument;
    }
  } catch (err) {
    console.warn('Failed to load default resume from MongoDB, falling back to file', err);
  }

  // 2. Fall back to JSON file or built-in
  const fileResume = loadFromFile();
  cachedDefaultResume = fileResume;
  cacheTime = now;
  return JSON.parse(JSON.stringify(fileResume)) as ResumeDocument;
}

export async function getDefaultResumeSource(): Promise<'mongodb' | 'file' | 'builtin'> {
  try {
    const dbResume = await getDefaultResumeFromDb();
    if (dbResume) return 'mongodb';
  } catch {
    // ignore
  }
  return process.env.DEFAULT_RESUME_TEMPLATE_PATH ? 'file' : 'builtin';
}