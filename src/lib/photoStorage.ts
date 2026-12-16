import { mkdir, readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { get, put, list, del } from '@vercel/blob';

const directory = join(process.cwd(), 'data', 'uploads', 'photos');
const retention = 24 * 60 * 60 * 1000;

function usesBlob() {
  const mode = process.env.PHOTO_STORAGE || (process.env.VERCEL === '1' ? 'blob' : 'disk');
  if (mode === 'blob') return true;
  if (mode === 'disk' && process.env.VERCEL !== '1') return false;
  throw new Error('Invalid PHOTO_STORAGE for this deployment');
}

export function validPhotoName(name: string) {
  return /^[\w-]{1,240}\.(?:jpg|jpeg|png|webp|gif)$/i.test(name);
}

export function photoType(name: string) {
  const ext = name.split('.').pop()?.toLowerCase();
  return ext === 'png' || ext === 'gif' || ext === 'webp' ? 'image/' + ext : 'image/jpeg';
}

export async function savePhoto(name: string, bytes: Buffer) {
  if (!validPhotoName(name)) throw new Error('Invalid photo filename');
  if (usesBlob()) {
    await put('photos/' + name, bytes, {
      access: 'private', addRandomSuffix: false, allowOverwrite: false,
      contentType: photoType(name),
    });
    return;
  }
  await mkdir(directory, { recursive: true });
  await writeFile(join(directory, name), bytes, { flag: 'wx' });
}

function expired(name: string, timestamp: number) {
  return name.startsWith('guest-') && Date.now() - timestamp >= retention;
}

export async function readPhoto(name: string) {
  if (!validPhotoName(name)) return null;
  if (usesBlob()) {
    const result = await get('photos/' + name, { access: 'private' });
    if (!result || result.statusCode !== 200) return null;
    if (expired(name, result.blob.uploadedAt.getTime())) {
      await result.stream.cancel();
      return null;
    }
    return Buffer.from(await new Response(result.stream).arrayBuffer());
  }
  const file = join(directory, name);
  try {
    if (name.startsWith('guest-') && expired(name, (await stat(file)).mtimeMs)) return null;
    return await readFile(file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null;
    throw error;
  }
}

// Expiration is enforced when reading even between cleanup runs.
export async function cleanupGuestPhotos() {
  if (usesBlob()) {
    let cursor: string | undefined;
    do {
      const page = await list({ prefix: 'photos/guest-', cursor, limit: 100 });
      const stale = page.blobs.filter(b => expired(b.pathname.slice('photos/'.length), b.uploadedAt.getTime()));
      if (stale.length) await del(stale.map(b => b.url));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor);
    return;
  }
  for (const name of await readdir(directory)) {
    if (!name.startsWith('guest-') || !validPhotoName(name)) continue;
    const file = join(directory, name);
    try {
      if (expired(name, (await stat(file)).mtimeMs)) await unlink(file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }
}
