export type ResumeSchemaVersion = 2;

export type DividerMode = 'all' | 'firstOnly' | 'none';

export type ResumeSectionMode = 'view' | 'edit';

export type ResumeSectionType =
  | 'identity'
  | 'summary'
  | 'skills'
  | 'workExperiences'
  | 'projects'
  | 'education'
  | 'certifications'
  | 'additionalInformation'
  | 'custom'
  | 'other';

export type ResumeBlockType =
  | 'identityBlock'
  | 'standardBlock'
  | 'textBlock'
  | 'listBlock'
  | 'other';

export type ResumeRowType =
  | 'nameRow'
  | 'ageRow'
  | 'contactRow'
  | 'titleRow'
  | 'dateRow'
  | 'locationRow'
  | 'bulletList'
  | 'languageRow'
  | 'infoRow'
  | 'linkRow'
  | 'textRow'
  | 'photoRow'
  | 'tagsRow'
  | 'titleDateRow' 
  | 'subtitleLocationRow'
  | 'other';

export type AgeRow = ResumeRowBase & {
  type: 'ageRow';
  age: string;
};

export type LanguageLevel =
  | 'Native'
  | 'Fluent'
  | 'Professional'
  | 'Intermediate'
  | 'Basic'
  | 'A1'
  | 'A2'
  | 'B1'
  | 'B2'
  | 'C1'
  | 'C2'
  | 'Other';

export type PhotoSize = 'mini' | 'medium' | 'max' | 'other';

export type PageFlowMode = 'section' | 'block';

export type ResumeDocument = {
  id: string;
  ownerId?: string;
  schemaVersion: ResumeSchemaVersion;
  title: string;
  sections: ResumeSection[];
  createdAt?: string;
  updatedAt?: string;
  pageFlowMode?: PageFlowMode;
};

export type ResumeSection = {
  id: string;
  type: ResumeSectionType;
  title: string;
  visible: boolean;
  fixed?: boolean;
  canHide?: boolean;
  canDrag?: boolean;
  canRemove?: boolean;
  canAddBlocks?: boolean;
  canAddRows?: boolean;
  canSortBlocks?: boolean;
  allowedRowTypes?: ResumeRowType[];
  description?: string;
  blocks: ResumeBlock[];
};

export type ResumeBlock = {
  id: string;
  type: ResumeBlockType;
  rows: ResumeRow[];
};

type ResumeRowBase = {
  id: string;
  type: ResumeRowType;
  visible?: boolean;
};

export type NameRow = ResumeRowBase & {
  type: 'nameRow';
  prefix: string;
  firstName: string;
  middleName: string;
  lastName: string;
  showMiddleName: boolean;
};

export type ContactRow = ResumeRowBase & {
  type: 'contactRow';
  city: string;
  state: string;
  country: string;
  phone: string;
  email: string;
  links: LinkItem[];
};

export type TitleRow = ResumeRowBase & {
  type: 'titleRow';
  primary: string;
  secondary: string;
  primaryPlaceholder?: string;
  secondaryPlaceholder?: string;
};

export type DateRow = ResumeRowBase & {
  type: 'dateRow';
  from: string;
  until: string;
  present: boolean;
  fromPlaceholder?: string;
  untilPlaceholder?: string;
  presentLabel?: string;
};

export type TitleDateRow = ResumeRowBase & {
  type: 'titleDateRow';
  title: string;
  titlePlaceholder?: string;
  dateFrom: string;
  dateUntil: string;
  present: boolean;
  dateFromPlaceholder?: string;
  dateUntilPlaceholder?: string;
  presentLabel?: string;
};

export type SubtitleLocationRow = ResumeRowBase & {
  type: 'subtitleLocationRow';
  subtitle: string;
  subtitlePlaceholder?: string;
  location: string;   // e.g. "San Francisco, CA" or "Remote"
  locationPlaceholder?: string;
};

export type LocationRow = ResumeRowBase & {
  type: 'locationRow';
  city: string;
  state: string;
  country: string;
  remote: boolean;
  showRemoteToggle?: boolean;
};

export type BulletItem = {
  id: string;
  text: string;
};

export type BulletListRow = ResumeRowBase & {
  type: 'bulletList';
  bullets: BulletItem[];
};

export type LanguageRow = ResumeRowBase & {
  type: 'languageRow';
  name: string;
  level: LanguageLevel;
};

export type InfoRow = ResumeRowBase & {
  type: 'infoRow';
  label: string;
  value: string;
};

export type LinkItem = {
  id: string;
  label: string;
  url: string;
};

export type LinkRow = ResumeRowBase & {
  type: 'linkRow';
  label: string;
  url: string;
};

export type TextRow = ResumeRowBase & {
  type: 'textRow';
  text: string;
  placeholder?: string;
};

export type PhotoRow = ResumeRowBase & {
  type: 'photoRow';
  src: string | null;
  size: PhotoSize;
};

export type TagsRow = ResumeRowBase & {
  type: 'tagsRow';
  tags: string[];
};

export type OtherRow = ResumeRowBase & {
  type: 'other';
};

export type ResumeRow =
  | NameRow
  | AgeRow
  | ContactRow
  | TitleRow
  | DateRow
  | LocationRow
  | BulletListRow
  | LanguageRow
  | InfoRow
  | LinkRow
  | TextRow
  | PhotoRow
  | TagsRow 
  | TitleDateRow 
  | SubtitleLocationRow 
  | OtherRow;

export const languageLevels: LanguageLevel[] = [
  'Native',
  'Fluent',
  'Professional',
  'Intermediate',
  'Basic',
  'A1',
  'A2',
  'B1',
  'B2',
  'C1',
  'C2',
  'Other',
];


export const languageLevelOptions = languageLevels.map((level) => ({
  label: level,
  value: level,
}));