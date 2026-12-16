import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import { createIdentitySection } from './createIdentitySection';
import { createSummarySection } from './createSummarySection';
import { createSkillsSection } from './createSkillsSection';
import { createWorkExperienceSection } from './createWorkExperienceSection';
import { createProjectsSection } from './createProjectsSection';
import { createEducationSection } from './createEducationSection';
import { createCertificationsSection } from './createCertificationsSection';
import { createAdditionalInformationSection } from './createAdditionalInformationSection';

export function createInitialResumeDocument(): ResumeDocument {
  return {
    id: 'local-resume-draft',
    schemaVersion: 2,
    title: 'Software Developer Resume',
    sections: [
      createIdentitySection(),
      createSummarySection(),
      createSkillsSection(),
      createWorkExperienceSection(),
      createProjectsSection(),
      createEducationSection(),
      createCertificationsSection(),
      createAdditionalInformationSection(),
    ],
  };
}