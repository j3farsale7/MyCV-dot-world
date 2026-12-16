// src/lib/htmlSanitizer.ts
/**
 * Lightweight HTML sanitizer for resume content.
 * Escapes all user-generated text to prevent XSS.
 */

const HTML_ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
  '/': '&#x2F;',
};

export function escapeHtml(value: string): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[&<>"'/]/g, (char) => HTML_ENTITIES[char] || char);
}

const ALLOWED_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

export function sanitizeUrl(url: string): string {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // 1. Already a valid absolute URL with an allowed protocol
  try {
    const parsed = new URL(trimmed);
    if (ALLOWED_URL_PROTOCOLS.has(parsed.protocol)) {
      return escapeHtml(trimmed);
    }
    return '';
  } catch {
    // not a valid absolute URL – try to fix it
  }

  // 2. Looks like a domain with optional path (e.g. github.com/user)
  //    Prepend https:// and validate again
  if (/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}(\/.*)?$/.test(trimmed)) {
    const httpsUrl = `https://${trimmed}`;
    try {
      const parsed = new URL(httpsUrl);
      if (ALLOWED_URL_PROTOCOLS.has(parsed.protocol)) {
        return escapeHtml(httpsUrl);
      }
    } catch {
      // ignore
    }
  }

  // 3. Fallback for http/https without full parsing (unlikely needed)
  if (/^https?:\/\//i.test(trimmed)) {
    return escapeHtml(trimmed);
  }

  if (/^mailto:/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }

  return '';
}

export function isSafeDataUrl(value: string): boolean {
  if (typeof value !== 'string') return false;
  if (/^data:image\/(png|jpeg|jpg|gif|webp|svg\+xml);base64,/i.test(value)) {
    return true;
  }
  // Allow uploaded photo paths
  if (/^\/uploads\/photos\//i.test(value)) {
    return true;
  }
  return false;
}

export function sanitizePhotoSrc(src: string | null): string {
  if (!src || typeof src !== 'string') return '';
  if (isSafeDataUrl(src)) return src;
  return sanitizeUrl(src);
}

