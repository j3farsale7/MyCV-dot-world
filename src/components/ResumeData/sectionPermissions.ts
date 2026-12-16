import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export function isIdentitySection(section: ResumeSection) {
  return section.type === 'identity';
}

export function canRemoveResumeSection(section: ResumeSection) {
  return !isIdentitySection(section);
}

export function canHideResumeSection(section: ResumeSection) {
  return !isIdentitySection(section) && section.canHide !== false;
}