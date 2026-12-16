import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export type PageFlowMode = 'section' | 'block';

export type PageFlowSectionSlot = {
  section: ResumeSection;
  hideDivider: boolean;
};

export type PageFlowPageNumber = number;

export type PageFlowItemKind = 'section' | 'blockFragment';

export type PageFlowItem = {
  id: string;
  kind: PageFlowItemKind;
  originalSectionId: string;
  section: ResumeSection;
  hideDivider: boolean;
};

export type PageFlowPage = {
  id: string;
  items: PageFlowItem[];
};
