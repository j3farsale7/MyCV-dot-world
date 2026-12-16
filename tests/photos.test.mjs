// node --experimental-test-module-mocks --test tests/photos.test.mjs
import { test, mock, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, utimes, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = await mkdtemp(join(tmpdir(), 'cvds-photo-'));
const cwd = process.cwd();
process.chdir(root);
after(async () => {
  process.chdir(cwd);
  await rm(root, { recursive: true, force: true });
});
const bytes = Buffer.from([255, 216, 255, 217]);
let uploadedAt = new Date();
let removed;
mock.module('@vercel/blob', { namedExports: {
  async put(path, data, options) {
    assert.equal(path, 'photos/guest-test.jpg');
    assert.equal(options.access, 'private');
    assert.equal(options.allowOverwrite, false);
    assert.deepEqual(data, bytes);
  },
  async get(path, options) {
    assert.equal(options.access, 'private');
    assert.equal(path, 'photos/guest-test.jpg');
    return { statusCode: 200, blob: { uploadedAt }, stream: new Response(bytes).body };
  },
  async list({ prefix }) {
    assert.equal(prefix, 'photos/guest-');
    return { blobs: [{ pathname: prefix + 'test.jpg', uploadedAt, url: 'old' },
      { pathname: prefix + 'fresh.jpg', uploadedAt: new Date(), url: 'new' }] };
  },
  async del(urls) { removed = urls; },
} });
const { savePhoto, readPhoto, cleanupGuestPhotos } = await import('../src/lib/photoStorage.ts');
test('disk preserves user photos and expires guests', async () => {
  delete process.env.VERCEL;
  delete process.env.PHOTO_STORAGE;
  const dir = join(root, 'data/uploads/photos');
  for (const name of ['user-123-test.jpg', 'guest-test.jpg']) {
    await savePhoto(name, bytes);
    assert.deepEqual(await readPhoto(name), bytes);
    await assert.rejects(savePhoto(name, bytes), { code: 'EEXIST' });
    await utimes(join(dir, name), new Date(0), new Date(0));
  }
  assert.equal(await readPhoto('guest-test.jpg'), null);
  await cleanupGuestPhotos();
  assert.deepEqual(await readdir(dir), ['user-123-test.jpg']);
  assert.deepEqual(await readPhoto('user-123-test.jpg'), bytes);
  assert.equal(await readPhoto('missing.png'), null);
});
test('rejects path traversal and unsupported extensions', async () => {
  for (const name of ['../secret.jpg', 'file.svg', 'a/b.png']) {
    assert.equal(await readPhoto(name), null);
    await assert.rejects(savePhoto(name, bytes));
  }
});
test('Vercel selects private Blob, preserves names and expires only stale guests', async () => {
  process.env.VERCEL = '1';
  await savePhoto('guest-test.jpg', bytes);
  assert.deepEqual(await readPhoto('guest-test.jpg'), bytes);
  uploadedAt = new Date(0);
  assert.equal(await readPhoto('guest-test.jpg'), null);
  await cleanupGuestPhotos();
  assert.deepEqual(removed, ['old']);
});
