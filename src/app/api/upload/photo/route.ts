// src/app/api/upload/photo/route.ts
import { after, NextRequest, NextResponse } from 'next/server';
import { savePhoto, cleanupGuestPhotos } from '@/lib/photoStorage';
import { randomBytes } from 'crypto';
import { auth } from '@/auth';
import { checkRateLimit } from '@/lib/rateLimiter';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { getPhotoUploadCount, incrementPhotoUploadCount } from '@/lib/captchaTracking';
import { getClientIp } from '@/lib/getClientIp';

const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

// Rate limits
const AUTH_UPLOAD_LIMIT = 30;
const AUTH_UPLOAD_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const GUEST_UPLOAD_LIMIT = 15;
const GUEST_UPLOAD_WINDOW_MS = 60 * 60 * 1000; // 1 hour

const DAILY_FREE_PHOTO_UPLOADS = 5;

// Magic bytes for content validation (prevents extension spoofing)
const MAGIC_BYTES: Record<string, { offset: number; bytes: number[] }> = {
  'image/jpeg': { offset: 0, bytes: [0xFF, 0xD8, 0xFF] },
  'image/png':  { offset: 0, bytes: [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A] },
  'image/webp': { offset: 0, bytes: [0x52, 0x49, 0x46, 0x46] }, // "RIFF"
};

/* function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || '127.0.0.1';
} */

function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
  const spec = MAGIC_BYTES[mimeType];
  if (!spec) return false;

  for (let i = 0; i < spec.bytes.length; i++) {
    if (buffer[spec.offset + i] !== spec.bytes[i]) return false;
  }

  // WebP extra check: bytes 8-11 must be "WEBP"
  if (mimeType === 'image/webp') {
    return buffer.slice(8, 12).toString('ascii') === 'WEBP';
  }

  return true;
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const isAuthenticated = Boolean(session?.user?.id);
  /* const clientIp = getClientIp(request); */
  const clientIp = await getClientIp(request);

  // ── 1. Rate Limiting ──────────────────────────────────────────────
  const rateLimitKey = isAuthenticated
    ? `photo-upload:user:${session!.user!.id}`
    : `photo-upload:ip:${clientIp}`;
  const rateLimit = isAuthenticated ? AUTH_UPLOAD_LIMIT : GUEST_UPLOAD_LIMIT;
  const rateWindow = isAuthenticated ? AUTH_UPLOAD_WINDOW_MS : GUEST_UPLOAD_WINDOW_MS;

  const { allowed } = await checkRateLimit(rateLimitKey, rateLimit, rateWindow);
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many uploads. Please wait before trying again.' },
      { status: 429 }
    );
  }

  // ── 2. Daily Upload Count & CAPTCHA Gate ──────────────────────────
  const uploadIdentifier = isAuthenticated
    ? `user:${session!.user!.id}`
    : `guest:${clientIp}`;
  const uploadCount = await getPhotoUploadCount(uploadIdentifier);

  if (uploadCount >= DAILY_FREE_PHOTO_UPLOADS) {
    const turnstileToken = request.headers.get('X-Turnstile-Token');
    if (!turnstileToken || !(await verifyTurnstileToken(turnstileToken, clientIp))) {
      return NextResponse.json(
        {
          challengeRequired: true,
          purpose: `You've used your ${DAILY_FREE_PHOTO_UPLOADS} free photo uploads today. Please verify to continue.`,
        },
        { status: 403 }
      );
    }
  }

  // ── 3. Parse & Validate Upload ────────────────────────────────────
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Invalid form data.' }, { status: 400 });
  }

  const file = formData.get('file') as File | null;
  if (!file) {
    return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
  }

  // MIME type whitelist
  if (!ALLOWED_TYPES.includes(file.type as typeof ALLOWED_TYPES[number])) {
    return NextResponse.json(
      { error: 'Invalid file type. Only JPEG, PNG, and WebP are allowed.' },
      { status: 400 }
    );
  }

  // Size check
  if (file.size === 0) {
    return NextResponse.json({ error: 'File is empty.' }, { status: 400 });
  }
  if (file.size > MAX_FILE_SIZE) {
    return NextResponse.json(
      { error: 'File too large.' },
      { status: 400 }
    );
  }

  // Read buffer and validate magic bytes (prevents extension spoofing)
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (!validateMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { error: 'File content does not match the declared image type.' },
      { status: 400 }
    );
  }

  // ── 4. Generate Safe Filename ─────────────────────────────────────
  const safeExt = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const prefix = isAuthenticated ? `user-${session!.user!.id}` : 'guest';
  const uniqueId = randomBytes(8).toString('hex');
  const filename = `${prefix}-${uniqueId}.${safeExt}`;

  // ── 5. Save photo ───────────────────────────────────────────────
  await savePhoto(filename, buffer);
  if (!isAuthenticated) {
    after(async () => {
      try {
        await cleanupGuestPhotos();
      } catch {
        console.warn('Guest photo cleanup failed');
      }
    });
  }

  // ── 6. Increment daily upload counter ─────────────────────────────
  await incrementPhotoUploadCount(uploadIdentifier);

  return NextResponse.json({
    success: true,
    url: `/uploads/photos/${filename}`,
    filename,
  });
}