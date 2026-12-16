import type { Document } from 'mongodb';
import type { ResumeTemplateSummary } from './resumeTemplates';
import { ensureResumeTemplatesSeeded, type SavedResumeTemplateDocument } from './resumeTemplates';
import { getMongoDb } from './mongodb';
import type { ResumeDocument, ResumeRow } from '@/components/ResumeData/resumeTypes';

const RESUME_TEMPLATES_COLLECTION = 'resumeTemplates';

export type TemplateSearchScope = 'all' | 'title' | 'sections' | 'content';

export type TemplateSearchParams = {
  query?: string | null;
  skip?: number;
  limit?: number;
  scope?: TemplateSearchScope;
};

export type TemplateSearchResult = {
  templates: ResumeTemplateSummary[];
  total: number;
  hasMore: boolean;
  nextSkip: number;
  scope: TemplateSearchScope;
};

// Scoring weights per matched query word
const SCORE_TITLE = 100;
const SCORE_SECTION_TITLE = 50;
const SCORE_PROFESSION = 35;
const SCORE_DESCRIPTION = 25;
const SCORE_TAG = 20;
const SCORE_CONTENT = 10;

function clampLimit(limit: number | undefined) {
  if (!Number.isFinite(limit)) return 10;
  return Math.min(Math.max(Number(limit), 1), 30);
}

function normalizeSkip(skip: number | undefined) {
  if (!Number.isFinite(skip)) return 0;
  return Math.max(0, Number(skip));
}

function normalizeScope(scope: TemplateSearchScope | undefined): TemplateSearchScope {
  if (scope === 'title' || scope === 'sections' || scope === 'content' || scope === 'all') {
    return scope;
  }
  return 'all';
}

function parseQueryWords(query?: string | null): string[] {
  const normalized = query?.trim().toLowerCase();
  if (!normalized) return [];
  return normalized
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean)
    .slice(0, 8);
}

/**
 * Extracts flattened searchable text from a resume document.
 * Separates section titles from deeper row-level content so
 * we can weight them differently during scoring.
 */
function extractResumeText(resume: ResumeDocument | undefined): {
  sectionTitles: string;
  content: string;
} {
  if (!resume || !Array.isArray(resume.sections)) {
    return { sectionTitles: '', content: '' };
  }

  const sectionTitles: string[] = [];
  const content: string[] = [];

  for (const section of resume.sections) {
    if (section.title) sectionTitles.push(section.title);

    for (const block of section.blocks ?? []) {
      for (const row of block.rows ?? []) {
        const text = extractRowText(row);
        if (text) content.push(text);
      }
    }
  }

  return {
    sectionTitles: sectionTitles.join(' ').toLowerCase(),
    content: content.join(' ').toLowerCase(),
  };
}

function extractRowText(row: ResumeRow): string {
  switch (row.type) {
    case 'textRow':
      return row.text ?? '';
    case 'titleRow':
      return [row.primary, row.secondary].filter(Boolean).join(' ');
    case 'infoRow':
      return [row.label, row.value].filter(Boolean).join(' ');
    case 'bulletList':
      return (row.bullets ?? []).map((b) => b.text).filter(Boolean).join(' ');
    case 'nameRow':
      return [row.prefix, row.firstName, row.middleName, row.lastName]
        .filter(Boolean)
        .join(' ');
    case 'linkRow':
      return [row.label, row.url].filter(Boolean).join(' ');
    case 'languageRow':
      return [row.name, row.level].filter(Boolean).join(' ');
    case 'locationRow':
      return [row.city, row.state, row.country].filter(Boolean).join(' ');
    case 'contactRow':
      return [row.city, row.state, row.country, row.phone, row.email].filter(Boolean).join(' ');
    case 'ageRow':
      return row.age ?? '';
    default:
      return '';
  }
}

/**
 * Counts how many times a word appears in a haystack.
 * Used to reward templates that mention a keyword multiple times.
 */
function countOccurrences(haystack: string, needle: string): number {
  if (!needle || !haystack) return 0;
  let count = 0;
  let pos = 0;
  while ((pos = haystack.indexOf(needle, pos)) !== -1) {
    count += 1;
    pos += needle.length;
  }
  return count;
}

type ScoredTemplate = {
  template: SavedResumeTemplateDocument;
  score: number;
  resumeText: ReturnType<typeof extractResumeText>;
};

function scoreTemplate(
  template: SavedResumeTemplateDocument,
  queryWords: string[],
  scope: TemplateSearchScope
): ScoredTemplate {
  const resumeText = extractResumeText(template.resume);

  const title = (template.title ?? '').toLowerCase();
  const profession = (template.profession ?? '').toLowerCase();
  const description = (template.description ?? '').toLowerCase();
  const tagsText = (template.tags ?? []).join(' ').toLowerCase();

  let score = 0;

  for (const word of queryWords) {
    if (scope === 'all' || scope === 'title') {
      score += countOccurrences(title, word) * SCORE_TITLE;
    }

    if (scope === 'all' || scope === 'sections') {
      score += countOccurrences(resumeText.sectionTitles, word) * SCORE_SECTION_TITLE;
    }

    if (scope === 'all' || scope === 'content') {
      score += countOccurrences(profession, word) * SCORE_PROFESSION;
      score += countOccurrences(description, word) * SCORE_DESCRIPTION;
      score += countOccurrences(tagsText, word) * SCORE_TAG;
      score += countOccurrences(resumeText.content, word) * SCORE_CONTENT;
    }
  }

  return { template, score, resumeText };
}

function toTemplateSummary(document: Document | SavedResumeTemplateDocument): ResumeTemplateSummary {
  const doc = document as SavedResumeTemplateDocument;
  return {
    key: String(doc.key ?? ''),
    templateId: String(doc.templateId ?? doc.key ?? ''),
    title: String(doc.title ?? ''),
    profession: String(doc.profession ?? ''),
    experienceLevel: doc.experienceLevel,
    description: String(doc.description ?? ''),
    tags: Array.isArray(doc.tags)
      ? doc.tags.filter((tag): tag is string => typeof tag === 'string')
      : [],
    isActive: Boolean(doc.isActive),
    source: doc.source === 'admin' || doc.source === 'local-seed' ? doc.source : 'local-seed',
    createdAt: String(doc.createdAt ?? ''),
    updatedAt: String(doc.updatedAt ?? ''),
  };
}

export async function searchResumeTemplateSummaries({
  query,
  skip,
  limit,
  scope,
}: TemplateSearchParams = {}): Promise<TemplateSearchResult> {
  await ensureResumeTemplatesSeeded();

  const safeSkip = normalizeSkip(skip);
  const safeLimit = clampLimit(limit);
  const safeScope = normalizeScope(scope);
  const queryWords = parseQueryWords(query);

  const db = await getMongoDb();
  const collection = db.collection(RESUME_TEMPLATES_COLLECTION);

  // Fetch all active templates. With ~300 templates this is cheap,
  // and it lets us score resume content that MongoDB regex can't easily reach.
  const allTemplates = (await collection
    .find({ isActive: true })
    .toArray()) as unknown as SavedResumeTemplateDocument[];

  // If no query, fall back to a stable alphabetical order
  if (queryWords.length === 0) {
    const sorted = [...allTemplates].sort((a, b) => {
      const aLabel = `${a.profession} ${a.title}`;
      const bLabel = `${b.profession} ${b.title}`;
      return aLabel.localeCompare(bLabel);
    });

    const paged = sorted.slice(safeSkip, safeSkip + safeLimit);
    return {
      templates: paged.map(toTemplateSummary),
      total: sorted.length,
      hasMore: safeSkip + safeLimit < sorted.length,
      nextSkip: safeSkip + paged.length,
      scope: safeScope,
    };
  }

  // Score every template, keep only those with score > 0
  const scored: ScoredTemplate[] = [];
  for (const template of allTemplates) {
    const result = scoreTemplate(template, queryWords, safeScope);
    if (result.score > 0) scored.push(result);
  }

  // Sort: highest score first, then alphabetical as tiebreaker
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const aLabel = `${a.template.profession} ${a.template.title}`;
    const bLabel = `${b.template.profession} ${b.template.title}`;
    return aLabel.localeCompare(bLabel);
  });

  const total = scored.length;
  const paged = scored.slice(safeSkip, safeSkip + safeLimit);

  return {
    templates: paged.map((s) => toTemplateSummary(s.template)),
    total,
    hasMore: safeSkip + safeLimit < total,
    nextSkip: safeSkip + paged.length,
    scope: safeScope,
  };
}