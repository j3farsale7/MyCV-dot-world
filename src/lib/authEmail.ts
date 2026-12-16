// src/lib/authEmail.ts
import { createTransport } from 'nodemailer';
const defaultFrom = 'Resume Builder <no-reply@mycv.local>';

function getAppUrl() {
  if (process.env.VERCEL_ENV === 'preview') {
    const host = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
    if (!host || !/^[a-z0-9.-]+$/i.test(host)) {
      console.error('[AuthEmail] Missing or invalid preview hostname');
      throw new Error('Missing or invalid VERCEL_URL for preview email');
    }
    return 'https://' + host;
  }
  return (
    process.env.AUTH_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'http://localhost:3000'
  ).replace(/\/$/, '');
}

function shouldLogEmailLinks() {
  return process.env.AUTH_LOG_EMAIL_LINKS === 'true' || !process.env.EMAIL_SERVER;
}

// A pasted dotenv assignment can include literal quotes in dashboard values.
function mailSetting(key: 'EMAIL_SERVER' | 'EMAIL_FROM') {
  let value = process.env[key]?.trim() ?? '';
  if (value.startsWith(key + '=')) value = value.slice(key.length + 1).trim();
  if ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

function invalidMailSetting(key: 'EMAIL_SERVER' | 'EMAIL_FROM'): never {
  console.error('[AuthEmail] Invalid configuration:', key);
  throw new Error('Invalid mail configuration');
}

function resendKey(server: string) {
  if (/^re_[\w-]+$/.test(server)) return server;
  if (!/^smtps?:\/\//i.test(server) || /[\r\n]/.test(server)) return invalidMailSetting('EMAIL_SERVER');
  try {
    const parsed = new URL(server);
    if (!parsed.hostname) throw new Error();
    if (parsed.hostname.toLowerCase() !== 'smtp.resend.com') return null;
    const password = decodeURIComponent(parsed.password);
    if (parsed.username !== 'resend' || !/^re_[\w-]+$/.test(password)) throw new Error();
    return password;
  } catch {
    // Do not log the URL or the parser exception, which contains the credential.
    return invalidMailSetting('EMAIL_SERVER');
  }
}

async function sendWithResend(key: string, message: {
  from: string; to: string; subject: string; text: string; html: string;
}) {
  let response: Response;
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(12000),
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        'User-Agent': 'Resume Builder-Auth/1.0',
      },
      body: JSON.stringify({ ...message, to: [message.to] }),
    });
  } catch {
    console.error('[AuthEmail] Resend network failure');
    throw new Error('Authentication email delivery failed');
  }
  if (!response.ok) {
    console.error('[AuthEmail] Resend rejected message', response.status);
    throw new Error('Authentication email delivery failed');
  }
  console.info('[AuthEmail] Resend accepted message');
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function createEmailHtml({
  title,
  intro,
  buttonLabel,
  url,
  outro,
}: {
  title: string;
  intro: string;
  buttonLabel: string;
  url: string;
  outro: string;
}) {
  const escapedUrl = escapeHtml(url);
  return [
    '<body style="font-family: Arial, sans-serif; line-height: 1.5; color: #111827;">',
    `<h1 style="font-size: 20px; margin: 0 0 12px;">${escapeHtml(title)}</h1>`,
    `<p>${escapeHtml(intro)}</p>`,
    `<p><a href="${escapedUrl}" style="display: inline-block; font-weight: 700; color: #0050b4;">${escapeHtml(buttonLabel)}</a></p>`,
    `<p style="font-size: 12px; color: #666;">${escapedUrl}</p>`,
    `<p>${escapeHtml(outro)}</p>`,
    '<p style="font-size: 12px; color: #666;">If this was not you, you can ignore this email.</p>',
    '</body>',
  ].join('');
}

async function sendAuthEmail({
  to,
  subject,
  text,
  html,
  logLabel,
  url,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
  logLabel: string;
  url: string;
}) {
  if (process.env.VERCEL === '1' && (shouldLogEmailLinks() || !process.env.EMAIL_FROM)) {
    console.error('[AuthEmail] Invalid email configuration', {
      missingServer: !process.env.EMAIL_SERVER,
      missingSender: !process.env.EMAIL_FROM,
      linkLogging: process.env.AUTH_LOG_EMAIL_LINKS === 'true',
    });
    throw new Error('Configure EMAIL_SERVER and EMAIL_FROM and disable email link logging on Vercel.');
  }
  if (shouldLogEmailLinks()) {
    console.log('\n========================================');
    console.log(`Resume Builder ${logLabel}`);
    console.log('Email:', to);
    console.log('Open this URL in your browser:');
    console.log(url);
    console.log('========================================\n');
    return;
  }

  const server = mailSetting('EMAIL_SERVER');
  const from = (mailSetting('EMAIL_FROM') || (process.env.VERCEL === '1' ? '' : defaultFrom))
    .replace(/\\([<>])/g, '$1');
  if (!from || /[\r\n]/.test(from)) return invalidMailSetting('EMAIL_FROM');

  // Use HTTPS on Vercel with the same Resend credential. Never retry via
  // SMTP after an ambiguous network error, which could duplicate the mail.
  if (process.env.VERCEL === '1') {
    const key = resendKey(server);
    if (key) return sendWithResend(key, { from, to, subject, text, html });
  }
  if (!/^smtps?:\/\//i.test(server)) return invalidMailSetting('EMAIL_SERVER');

  try {
    const transport = createTransport({
      url: server,
      connectionTimeout: 10000,
      greetingTimeout: 5000,
      socketTimeout: 15000,
    });
    const result = await transport.sendMail({ to, from, subject, text, html });
    if (result.rejected?.length || result.pending?.length) {
      console.error('[AuthEmail] Recipient rejected or pending');
      throw new Error('Delivery incomplete');
    }
    console.info('[AuthEmail] SMTP accepted message');
  } catch (error) {
    // SMTP messages can include addresses, credentials or links. Only log known codes.
    const { code, responseCode } = (error ?? {}) as { code?: string; responseCode?: number };
    const known = ['EAUTH', 'ECONNECTION', 'ETIMEDOUT', 'EDNS', 'ESOCKET', 'EENVELOPE', 'EMESSAGE', 'ETLS'];
    console.error('[AuthEmail] SMTP delivery failed', {
      code: code && known.includes(code) ? code : 'OTHER',
      status: Number.isInteger(responseCode) ? responseCode : undefined,
    });
    throw new Error('Authentication email delivery failed');
  }
}

export function createVerificationUrl(token: string) {
  return `${getAppUrl()}/verify-email/${encodeURIComponent(token)}`;
}

export function createPasswordResetUrl(token: string) {
  return `${getAppUrl()}/reset-password/${encodeURIComponent(token)}`;
}

export async function sendEmailVerificationMessage({
  email,
  token,
}: {
  email: string;
  token: string;
}) {
  const url = createVerificationUrl(token);
  const subject = 'Verify your Resume Builder account';
  await sendAuthEmail({
    to: email,
    subject,
    logLabel: 'email verification link',
    url,
    text: [
      'Verify your Resume Builder account',
      '',
      'Open this link to verify your email address and sign in:',
      url,
      '',
      'This link expires in 2 hours.',
      '',
      'If you did not create a Resume Builder account, you can ignore this email.',
    ].join('\n'),
    html: createEmailHtml({
      title: 'Verify your Resume Builder account',
      intro: 'Open this link to verify your email address and sign in.',
      buttonLabel: 'Verify email',
      url,
      outro: 'This link expires in 2 hours.',
    }),
  });
}

export async function sendPasswordResetMessage({
  email,
  token,
}: {
  email: string;
  token: string;
}) {
  const url = createPasswordResetUrl(token);
  const subject = 'Reset your Resume Builder password';
  await sendAuthEmail({
    to: email,
    subject,
    logLabel: 'password reset link',
    url,
    text: [
      'Reset your Resume Builder password',
      '',
      'Open this link to choose a new password:',
      url,
      '',
      'This link expires in 1 hour.',
      '',
      'If you did not request a password reset, you can ignore this email.',
    ].join('\n'),
    html: createEmailHtml({
      title: 'Reset your Resume Builder password',
      intro: 'Open this link to choose a new password.',
      buttonLabel: 'Reset password',
      url,
      outro: 'This link expires in 1 hour.',
    }),
  });
}