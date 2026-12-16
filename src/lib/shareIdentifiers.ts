import { randomBytes, randomInt } from 'crypto';

export type PublicIdentifierType =
  | 'phone'
  | 'email'
  | 'generatedName'
  | 'adminCustom';

export type PublicIdentifierSelection =
  | {
      type: 'phone';
      value: string;
    }
  | {
      type: 'email';
      value: string;
    }
  | {
      type: 'generatedName';
      firstName: string;
      lastName: string;
    }
  | {
      type: 'adminCustom';
      value: string;
    };

export type NormalizedPublicIdentifier = {
  publicIdentifier: string;
  publicIdentifierType: PublicIdentifierType;
};

export const SHARE_WARNING_MESSAGES = {
  private:
    'Private links are unlisted and hard to guess, but anyone with the link can view the resume. Do not share this link with people you do not trust.',
  phone:
    'Your phone number will appear in the public URL. Anyone can copy it, share it, or scrape it if the page is public.',
  email:
    'Your email address will appear in the public URL. Anyone can copy it, share it, or scrape it if the page is public.',
  generatedName:
    'This creates a public URL using your first and last name plus four random digits.',
  adminCustom:
    'Custom public identifiers should only be assigned by an admin or developer.',
} as const;

export const RESERVED_PUBLIC_IDENTIFIERS = new Set([
  'admin',
  'api',
  'app',
  'auth',
  'blog',
  'contact',
  'dashboard',
  'docs',
  'favicon.ico',
  'help',
  'home',
  'login',
  'logout',
  'me',
  'pricing',
  'privacy',
  'private',
  'public',
  'register',
  'resume',
  'resumes',
  'settings',
  'signin',
  'signout',
  'signup',
  'support',
  'terms',
  'u',
  'user',
  'users',
]);

export function createPrivateShareToken() {
  return randomBytes(32).toString('base64url');
}

function removeDiacritics(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
}

function slugifyNamePart(value: string) {
  return removeDiacritics(value)
    .toLowerCase()
    .trim()
    .replace(/['"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function createFourRandomDigits() {
  return String(randomInt(1000, 10000));
}

export function isReservedPublicIdentifier(identifier: string) {
  return RESERVED_PUBLIC_IDENTIFIERS.has(identifier.toLowerCase());
}

export function assertPublicIdentifierIsAllowed(identifier: string) {
  if (!identifier.trim()) {
    throw new Error('Public identifier cannot be empty.');
  }

  if (identifier.includes('/')) {
    throw new Error('Public identifier cannot contain slashes.');
  }

  if (identifier.length > 120) {
    throw new Error('Public identifier is too long.');
  }

  if (isReservedPublicIdentifier(identifier)) {
    throw new Error('This public URL is reserved.');
  }
}

export function normalizePhoneIdentifier(value: string) {
  const trimmedValue = value.trim();

  if (!trimmedValue.startsWith('+')) {
    throw new Error('Phone public URLs must start with a + sign.');
  }

  const normalizedPhone = `+${trimmedValue.replace(/[^\d]/g, '')}`;
  const digitsOnly = normalizedPhone.replace(/[^\d]/g, '');

  if (digitsOnly.length < 8) {
    throw new Error('Phone number is too short.');
  }

  if (digitsOnly.length > 15) {
    throw new Error('Phone number is too long.');
  }

  assertPublicIdentifierIsAllowed(normalizedPhone);

  return normalizedPhone;
}

export function normalizeEmailIdentifier(value: string) {
  const normalizedEmail = value.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Invalid email address.');
  }

  assertPublicIdentifierIsAllowed(normalizedEmail);

  return normalizedEmail;
}

export function createGeneratedNameIdentifier({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) {
  const first = slugifyNamePart(firstName);
  const last = slugifyNamePart(lastName);

  const baseName = [first, last].filter(Boolean).join('-') || 'resume';
  const generatedIdentifier = `${baseName}-${createFourRandomDigits()}`;

  assertPublicIdentifierIsAllowed(generatedIdentifier);

  return generatedIdentifier;
}

export function normalizeAdminCustomIdentifier(value: string) {
  const normalizedIdentifier = removeDiacritics(value)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-');

  if (!/^[a-z0-9][a-z0-9_-]*$/.test(normalizedIdentifier)) {
    throw new Error(
      'Custom public URLs may only use lowercase letters, numbers, hyphens, and underscores.'
    );
  }

  assertPublicIdentifierIsAllowed(normalizedIdentifier);

  return normalizedIdentifier;
}

export function normalizePublicIdentifierSelection(
  selection: PublicIdentifierSelection
): NormalizedPublicIdentifier {
  switch (selection.type) {
    case 'phone':
      return {
        publicIdentifier: normalizePhoneIdentifier(selection.value),
        publicIdentifierType: 'phone',
      };

    case 'email':
      return {
        publicIdentifier: normalizeEmailIdentifier(selection.value),
        publicIdentifierType: 'email',
      };

    case 'generatedName':
      return {
        publicIdentifier: createGeneratedNameIdentifier({
          firstName: selection.firstName,
          lastName: selection.lastName,
        }),
        publicIdentifierType: 'generatedName',
      };

    case 'adminCustom':
      return {
        publicIdentifier: normalizeAdminCustomIdentifier(selection.value),
        publicIdentifierType: 'adminCustom',
      };

    default:
      throw new Error('Unsupported public identifier type.');
  }
}

export function normalizePublicIdentifierForLookup(identifier: string) {
  const decodedIdentifier = decodeURIComponent(identifier).trim();

  if (decodedIdentifier.startsWith('+')) {
    return normalizePhoneIdentifier(decodedIdentifier);
  }

  if (decodedIdentifier.includes('@')) {
    return normalizeEmailIdentifier(decodedIdentifier);
  }

  return normalizeAdminCustomIdentifier(decodedIdentifier);
}