// src/components/ResumeData/templates/resumeTemplateRegistry.ts
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import { createInitialResumeDocument } from '@/components/SectionBuilder/CommonSections/createInitialResumeDocument';

export type ResumeTemplateExperienceLevel =
  | 'student'
  | 'entry'
  | 'mid'
  | 'senior'
  | 'lead'
  | 'executive'
  | 'careerChange'
  | 'freelance'
  | 'other';

export type ResumeTemplateKey = string;

export type ResumeTemplateDefinition = {
  key: ResumeTemplateKey;
  title: string;
  profession: string;
  experienceLevel: ResumeTemplateExperienceLevel;
  description: string;
  tags: string[];
};

// The JSON structure includes the full resume document inside the definition
export type ResumeTemplateWithResume = ResumeTemplateDefinition & {
  resume: ResumeDocument;
};

const templates: ResumeTemplateWithResume[] = [{
  key: 'starter',
  title: 'Software Developer Resume',
  profession: 'Software Developer',
  experienceLevel: 'entry',
  description: 'An example resume with fictional information.',
  tags: ['starter'],
  resume: createInitialResumeDocument(),
}];

export const resumeTemplateRegistry: ResumeTemplateWithResume[] = templates;
export const resumeTemplateDefinitions = resumeTemplateRegistry;

export function getResumeTemplates() {
  return resumeTemplateRegistry;
}

export function getResumeTemplateByKey(templateKey?: string | null) {
  if (!templateKey) {
    return null;
  }
  return (
    resumeTemplateRegistry.find((template) => template.key === templateKey) ??
    null
  );
}

export function createResumeFromTemplate(
  templateKey?: string | null
): ResumeDocument {
  const template = templateKey ? getResumeTemplateByKey(templateKey) : null;
  
  if (template) {
    // Deep clone to prevent mutating the imported JSON module cache in memory
    return JSON.parse(JSON.stringify(template.resume));
  }
  
  // Fallback to the first template if key is missing or not found
  if (resumeTemplateRegistry.length > 0) {
    return JSON.parse(JSON.stringify(resumeTemplateRegistry[0].resume));
  }

  throw new Error('No resume templates are registered.');
}