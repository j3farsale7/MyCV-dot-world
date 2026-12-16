import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';

export type SavedResumeExtras = {
  privateShareEnabled?: boolean;
  privateShareToken?: string | null;
  privateShareCreatedAt?: string | null;

  publicShareEnabled?: boolean;
  publicIdentifier?: string | null;
  publicIdentifierType?: 'phone' | 'email' | 'generatedName' | 'adminCustom' | null;
  publicCreatedAt?: string | null;

  publicSlug?: string | null;
  isPublic?: boolean;

  isDefaultTemplate?: boolean; // add this line
};

export type EditableResumeClientPageProps = {
  initialResume: ResumeDocument & SavedResumeExtras;
  isAuthenticated: boolean;
  userEmail?: string | null;
  selectedTemplateTitle?: string | null;
};