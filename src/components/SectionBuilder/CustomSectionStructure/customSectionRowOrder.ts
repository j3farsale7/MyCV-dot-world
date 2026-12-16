import type { ResumeRowType } from '@/components/ResumeData/resumeTypes';

export const customSectionRecommendedRowOrder: ResumeRowType[] = [
  'titleRow',
  'dateRow',
  'locationRow',
  'infoRow',
  'linkRow',
  'tagsRow',
  'bulletList',
  'textRow',
  'other',
];

export const customSectionAllowedRowTypes: ResumeRowType[] = [
  'titleRow',
  'dateRow',
  'locationRow',
  'infoRow',
  'linkRow',
  'tagsRow', 
  'bulletList',
  'textRow',
  'titleDateRow', 
  'subtitleLocationRow',
  'languageRow',
  'other',
];

export const customSectionRowLabels: Record<ResumeRowType, string> = {
  nameRow: 'Name',
  ageRow: 'Age',
  contactRow: 'Contact',
  titleRow: 'Title',
  dateRow: 'Date',
  locationRow: 'Location',
  bulletList: 'Bullet list',
  languageRow: 'Language',
  infoRow: 'Info',
  linkRow: 'Link',
  tagsRow: 'Tags',
  titleDateRow: 'Title + Date',  
  subtitleLocationRow: 'Subtitle + Location', // ← new
  textRow: 'Text',
  photoRow: 'Photo',
  other: 'Other',
};

export function getCustomSectionRowLabel(rowType: ResumeRowType) {
  return customSectionRowLabels[rowType];
}
