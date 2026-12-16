export type ResumePageSize = 'a4' | 'letter' | 'legal';

export type ResumePageSizeConfig = {
  value: ResumePageSize;
  label: string;
  description: string;
  printSize: string;
};

export const resumePageSizeConfigs: Record<
  ResumePageSize,
  ResumePageSizeConfig
> = {
  a4: {
    value: 'a4',
    label: 'A4',
    description: '210 × 297 mm',
    printSize: 'A4',
  },
  letter: {
    value: 'letter',
    label: 'Letter',
    description: '8.5 × 11 in',
    printSize: 'Letter',
  },
  legal: {
    value: 'legal',
    label: 'Legal',
    description: '8.5 × 14 in',
    printSize: 'Legal',
  },
};

export const resumePageSizeOptions = Object.values(resumePageSizeConfigs);

export function isResumePageSize(value: unknown): value is ResumePageSize {
  return value === 'a4' || value === 'letter' || value === 'legal';
}