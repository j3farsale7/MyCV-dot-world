export const defaultAuthenticatedPath = '/resumes';
export const defaultGuestPath = '/login';

export function isSafeInternalCallbackUrl(value?: string | null): value is string {
  if (!value) {
    return false;
  }

  if (!value.startsWith('/')) {
    return false;
  }

  if (value.startsWith('//')) {
    return false;
  }

  return true;
}

export function getSafeCallbackUrl(value?: string | null): string {
  if (!isSafeInternalCallbackUrl(value)) {
    return defaultAuthenticatedPath;
  }

  return value;
}

export function createLoginPath(callbackUrl?: string | null): string {
  const safeCallbackUrl = getSafeCallbackUrl(callbackUrl);

  return `${defaultGuestPath}?callbackUrl=${encodeURIComponent(
    safeCallbackUrl
  )}`;
}