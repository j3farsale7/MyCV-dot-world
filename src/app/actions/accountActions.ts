// src/app/actions/accountActions.ts
'use server';

import { AuthError } from 'next-auth';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { signIn } from '@/auth';
import {
  AccountAuthError,
  resendEmailVerification,
  resetPasswordWithToken,
  startEmailRegistration,
  startPasswordReset,
} from '@/lib/accountAuth';
import { getSafeCallbackUrl } from '@/lib/authRedirects';
import { RateLimitError } from '@/lib/authRateLimit';
import { checkRateLimit } from '@/lib/rateLimiter';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { getClientIp } from '@/lib/getClientIp';

function readFormValue(formData: FormData, key: string) {
  return String(formData.get(key) ?? '').trim();
}

function encodeCallbackUrl(callbackUrl: string) {
  return encodeURIComponent(callbackUrl);
}

function getErrorCode(error: unknown) {
  if (error instanceof AccountAuthError) return error.code;
  if (error instanceof RateLimitError) return 'rate-limited';
  return 'unknown';
}

/* async function getClientIp() {
  const h = await headers();
  const forwarded = h.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || h.get('x-real-ip') || 'unknown';
} */

export async function loginWithPasswordAction(formData: FormData) {
  const email = readFormValue(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  const callbackUrl = getSafeCallbackUrl(readFormValue(formData, 'callbackUrl'));
  const turnstileToken = readFormValue(formData, 'turnstileToken');
  const ip = await getClientIp();

  // Verify CAPTCHA
  if (turnstileToken) {
    const captchaValid = await verifyTurnstileToken(turnstileToken, ip);
    if (!captchaValid) {
      redirect(`/login?error=captcha-failed&callbackUrl=${encodeCallbackUrl(callbackUrl)}`);
    }
  }

  try {
    await signIn('credentials', { email, password, redirectTo: callbackUrl });
  } catch (error) {
    if (error instanceof AuthError) {
      redirect(`/login?error=invalid&callbackUrl=${encodeCallbackUrl(callbackUrl)}`);
    }
    throw error;
  }
}

export async function signupAction(formData: FormData) {
  const email = readFormValue(formData, 'email').toLowerCase();
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');
  const agreedToTerms = formData.get('agreedToTerms') === 'true';
  const turnstileToken = readFormValue(formData, 'turnstileToken');
  const ip = await getClientIp();

  // Verify CAPTCHA
  if (turnstileToken) {
    const captchaValid = await verifyTurnstileToken(turnstileToken, ip);
    if (!captchaValid) {
      redirect('/signup?error=captcha-failed');
    }
  }

  try {
    await startEmailRegistration({ email, password, confirmPassword, agreedToTerms, ip });
  } catch (error) {
    const errorCode = getErrorCode(error);
    redirect(`/signup?error=${encodeURIComponent(errorCode)}`);
  }
  redirect('/check-email?type=verify');
}

export async function resendVerificationAction(formData: FormData) {
  const email = readFormValue(formData, 'email').toLowerCase();
  const ip = await getClientIp();
  try {
    await resendEmailVerification(email, ip);
  } catch (error) {
    const errorCode = getErrorCode(error);
    redirect(`/check-email?type=verify&error=${encodeURIComponent(errorCode)}`);
  }
  redirect('/check-email?type=verify');
}

export async function requestPasswordResetAction(formData: FormData) {
  const email = readFormValue(formData, 'email').toLowerCase();
  const turnstileToken = readFormValue(formData, 'turnstileToken');
  const ip = await getClientIp();

  // Verify CAPTCHA
  if (turnstileToken) {
    const captchaValid = await verifyTurnstileToken(turnstileToken, ip);
    if (!captchaValid) {
      redirect('/forgot-password?error=captcha-failed');
    }
  }

  try {
    // RATE LIMIT: Max 10 password reset emails per hour per email address
    const { allowed } = await checkRateLimit(`reset-email:${email}`, 10, 3600000);
    if (!allowed) {
      redirect(`/forgot-password?error=email-rate-limited`);
    }
    await startPasswordReset(email, ip);
  } catch (error) {
    const errorCode = getErrorCode(error);
    redirect(`/forgot-password?error=${encodeURIComponent(errorCode)}`);
  }
  redirect('/check-email?type=reset');
}

export async function resetPasswordAction(formData: FormData) {
  const token = readFormValue(formData, 'token');
  const password = String(formData.get('password') ?? '');
  const confirmPassword = String(formData.get('confirmPassword') ?? '');
  const turnstileToken = readFormValue(formData, 'turnstileToken');
  const ip = await getClientIp();

  // Verify CAPTCHA
  if (turnstileToken) {
    const captchaValid = await verifyTurnstileToken(turnstileToken, ip);
    if (!captchaValid) {
      redirect(`/reset-password/${encodeURIComponent(token)}?error=captcha-failed`);
    }
  }

  try {
    await resetPasswordWithToken({ token, password, confirmPassword });
  } catch (error) {
    const errorCode = getErrorCode(error);
    redirect(`/reset-password/${encodeURIComponent(token)}?error=${encodeURIComponent(errorCode)}`);
  }
  redirect('/login?reset=1');
}