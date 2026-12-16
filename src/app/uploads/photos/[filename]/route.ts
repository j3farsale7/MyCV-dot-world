// src/app/uploads/photos/[filename]/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { readPhoto, validPhotoName, photoType } from '@/lib/photoStorage';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ filename: string }> }
) {
  const { filename } = await params;
  if (!validPhotoName(filename)) return new NextResponse('Invalid filename', { status: 400 });
  try {
    const bytes = await readPhoto(filename);
    if (!bytes) return new NextResponse('Photo not found', { status: 404 });
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        'Content-Type': photoType(filename),
        'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new NextResponse('Photo storage unavailable', { status: 503 });
  }
}
