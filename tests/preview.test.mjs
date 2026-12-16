// Node 24: node --test tests/preview.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createVerificationUrl, createPasswordResetUrl, sendEmailVerificationMessage, sendPasswordResetMessage } from '../src/lib/authEmail.ts';
import { getMongoDatabaseName, getMongoClient } from '../src/lib/mongodb.ts';

test('preview emails use the deployment host and encode tokens', () => {
  process.env.VERCEL = '1';
  process.env.VERCEL_ENV = 'preview';
  process.env.AUTH_URL = 'https://production.example.invalid';
  delete process.env.VERCEL_BRANCH_URL;
  process.env.VERCEL_URL = 'preview.example.invalid';
  assert.equal(createVerificationUrl('a/b'), 'https://preview.example.invalid/verify-email/a%2Fb');
  assert.equal(createPasswordResetUrl('a?b'), 'https://preview.example.invalid/reset-password/a%3Fb');
  delete process.env.VERCEL_URL;
  assert.throws(() => createVerificationUrl('test'), /VERCEL_URL/);
});

test('preview verification and reset links stay on the branch across redeploys', () => {
  process.env.VERCEL_ENV = 'preview';
  process.env.VERCEL_BRANCH_URL = 'stable.example.invalid';
  for (const host of ['first.example.invalid', 'second.example.invalid']) {
    process.env.VERCEL_URL = host;
    assert.equal(createVerificationUrl('test'), 'https://stable.example.invalid/verify-email/test');
    assert.equal(createPasswordResetUrl('test'), 'https://stable.example.invalid/reset-password/test');
  }
  delete process.env.VERCEL_BRANCH_URL;
});

test('missing preview SMTP settings cannot print token links', async t => {
  process.env.VERCEL = '1';
  process.env.VERCEL_ENV = 'preview';
  process.env.VERCEL_URL = 'preview.example.invalid';
  delete process.env.EMAIL_SERVER;
  const log = t.mock.method(console, 'log', () => {});
  await assert.rejects(sendPasswordResetMessage({ email: 'test@example.invalid', token: 'sample' }), /EMAIL_SERVER/);
  assert.equal(log.mock.callCount(), 0);
});

test('preview requires a name and accepts an explicitly selected shared database', async () => {
  process.env.VERCEL_ENV = 'preview';
  delete process.env.MONGODB_URI;
  delete process.env.MONGODB_DB;
  await assert.rejects(getMongoClient(), /explicit MONGODB_DB/);
  process.env.MONGODB_DB = '   ';
  assert.throws(getMongoDatabaseName, /explicit MONGODB_DB/);
  process.env.MONGODB_DB = 'myCV';
  assert.equal(getMongoDatabaseName(), 'myCV');
  await assert.rejects(getMongoClient(), /MONGODB_URI/);
  process.env.MONGODB_DB = 'cvds_preview';
  assert.equal(getMongoDatabaseName(), 'cvds_preview');
});

test('Docker keeps the configured auth origin and database default', () => {
  delete process.env.VERCEL_ENV;
  delete process.env.VERCEL;
  delete process.env.MONGODB_DB;
  process.env.AUTH_URL = 'https://docker.example.invalid/';
  assert.equal(createVerificationUrl('test'), 'https://docker.example.invalid/verify-email/test');
  assert.equal(getMongoDatabaseName(), 'myCV');
});

test('invalid mail configuration fails without logging credentials or recipient', async t => {
  process.env.VERCEL = '1';
  process.env.VERCEL_ENV = 'preview';
  process.env.VERCEL_URL = 'preview.example.invalid';
  process.env.AUTH_LOG_EMAIL_LINKS = 'false';
  process.env.EMAIL_SERVER = '"dummy-key"';
  process.env.EMAIL_FROM = 'Resume Builder <sender@example.invalid>';
  const log = t.mock.method(console, 'error', () => {});
  await assert.rejects(sendPasswordResetMessage({ email: 'test@example.invalid', token: 'dummy-token' }), /Invalid mail configuration/);
  const output = JSON.stringify(log.mock.calls.map(call => call.arguments));
  assert.match(output, /EMAIL_SERVER/);
  assert.doesNotMatch(output, /dummy-key|dummy-token|example.invalid/);
});

test('signup and reset send clean messages for pasted Vercel settings', async t => {
  process.env.VERCEL = '1';
  process.env.VERCEL_ENV = 'preview';
  process.env.VERCEL_BRANCH_URL = 'stable.example.invalid';
  process.env.AUTH_LOG_EMAIL_LINKS = 'false';
  process.env.EMAIL_FROM = '"Resume Builder \\<no-reply@mail.example.invalid>"';
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return Response.json({ id: 'mock' });
  });
  const input = { email: 'test@example.invalid', token: 'dummy-token' };
  process.env.EMAIL_SERVER = ' "smtp://resend:re_dummy@smtp.resend.com:587" ';
  await sendEmailVerificationMessage(input);
  process.env.EMAIL_SERVER = 'EMAIL_SERVER=smtp://resend:re_dummy@smtp.resend.com:587';
  await sendPasswordResetMessage(input);
  assert.equal(calls.length, 2);
  for (const [index, { url, options }] of calls.entries()) {
    assert.equal(url, 'https://api.resend.com/emails');
    assert.equal(options.headers.Authorization, 'Bearer re_dummy');
    const payload = JSON.parse(options.body);
    assert.equal(payload.from, 'Resume Builder <no-reply@mail.example.invalid>');
    assert.deepEqual(payload.to, [input.email]);
    const link = 'https://stable.example.invalid/' + (index ? 'reset-password' : 'verify-email') + '/dummy-token';
    assert.ok(payload.html.includes(link) && payload.text.includes(link));
  }
});

test('Resend failures expose status only and never trigger a second send', async t => {
  process.env.VERCEL = '1';
  process.env.VERCEL_ENV = 'preview';
  process.env.VERCEL_URL = 'preview.example.invalid';
  process.env.EMAIL_FROM = 'sender@example.invalid';
  process.env.EMAIL_SERVER = 're_dummy';
  process.env.AUTH_LOG_EMAIL_LINKS = 'false';
  const log = t.mock.method(console, 'error', () => {});
  const api = t.mock.method(globalThis, 'fetch', async () => new Response('private-error', { status: 403 }));
  await assert.rejects(sendPasswordResetMessage({ email: 'test@example.invalid', token: 'dummy-token' }), /delivery failed/);
  assert.equal(api.mock.callCount(), 1);
  assert.deepEqual(log.mock.calls[0].arguments, ['[AuthEmail] Resend rejected message', 403]);
});
