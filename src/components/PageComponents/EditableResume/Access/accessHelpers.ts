import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import type { SavedResumeExtras } from '../EditableResumeClientPage.types';
import type { AccessMode, PublicShareChoice } from './accessTypes';

export const PRIVATE_WARNING =
  'Private links are unlisted and hard to guess, but anyone with the link can view the resume. Do not share this link with people you do not trust.';

export const PHONE_PUBLIC_WARNING =
  'Your phone number will appear in the public URL. Anyone can copy it, share it, or scrape it if the page is public.';

export const EMAIL_PUBLIC_WARNING =
  'Your email address will appear in the public URL. Anyone can copy it, share it, or scrape it if the page is public.';

export const GENERATED_PUBLIC_WARNING =
  'This creates a public URL using your first and last name plus four random digits. This is safer than exposing phone or email.';

export const ME_ONLY_DESCRIPTION =
  'Only you can access this saved resume while signed in. No share link is active.';

export function createAbsoluteUrlForCopy(path: string) {
  if (!path) {
    return '';
  }

  if (typeof window === 'undefined') {
    return path;
  }

  return `${window.location.origin}${path}`;
}

export function createPrivateSharePath(privateShareToken?: string | null) {
  if (!privateShareToken) {
    return '';
  }

  return `/private/${privateShareToken}`;
}

export function createPublicSharePath(publicIdentifier?: string | null) {
  if (!publicIdentifier) {
    return '';
  }

  return `/${publicIdentifier}`;
}

export function getPublicShareWarning(choice: PublicShareChoice) {
  switch (choice) {
    case 'phone':
      return PHONE_PUBLIC_WARNING;

    case 'email':
      return EMAIL_PUBLIC_WARNING;

    case 'generatedName':
    default:
      return GENERATED_PUBLIC_WARNING;
  }
}

export function getFallbackNameParts(resume: ResumeDocument) {
  const words = resume.title.trim().split(/\s+/).filter(Boolean);

  return {
    firstName: words[0] ?? 'resume',
    lastName: words.slice(1).join(' ') || 'user',
  };
}

export function getInitialAccessMode(
  resume: ResumeDocument & SavedResumeExtras
): AccessMode {
  if (resume.publicShareEnabled || resume.isPublic) {
    return 'publicPresence';
  }

  if (resume.privateShareEnabled) {
    return 'privateLink';
  }

  return 'meOnly';
}