import { getResumeTemplates } from './resumeTemplateRegistry';

export {
  createResumeFromTemplate,
  getResumeTemplateByKey,
  getResumeTemplates,
  type ResumeTemplateDefinition,
  type ResumeTemplateExperienceLevel,
  type ResumeTemplateKey,
} from './resumeTemplateRegistry';

/**
 * Backward-compatible export for older imports.
 * New code should prefer getResumeTemplates().
 */
export const resumeTemplates = getResumeTemplates();
