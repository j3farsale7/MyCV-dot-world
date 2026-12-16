// src/lib/turnstile.ts
export async function verifyTurnstileToken(
  token: string,
  ip?: string
): Promise<boolean> {
  const secretKey = process.env.TURNSTILE_SECRET_KEY;

  // In production, fail closed if secret is not configured
  if (process.env.NODE_ENV === 'production') {
    if (!secretKey) {
      console.error('TURNSTILE_SECRET_KEY not configured in production. Rejecting request.');
      return false;
    }
    if (!token) {
      return false;
    }
    // Remove test-token bypass in production
  } else {
    // Development only: allow bypass
    if (!secretKey) {
      console.warn('TURNSTILE_SECRET_KEY not configured. Skipping CAPTCHA verification (dev only).');
      return true;
    }
    if (!token || token === 'test-token') {
      return true;
    }
  }

  try {
    const body = new URLSearchParams({
      secret: secretKey!,
      response: token,
    });
    if (ip) {
      body.append('remoteip', ip);
    }

    const response = await fetch(
      'https://challenges.cloudflare.com/turnstile/v0/siteverify',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      }
    );
    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch (error) {
    console.error('Turnstile verification failed:', error);
    return false;
  }
}