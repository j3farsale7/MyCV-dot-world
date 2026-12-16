// src/lib/authGuards.ts
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { createLoginPath } from './authRedirects';
import { isEmailBlocked, isUserBlocked } from './blocklist';

export async function getCurrentSession() {
  return auth();
}

export async function requireSession(callbackUrl = '/resumes') {
  const session = await auth();
  if (!session?.user?.id) {
    redirect(createLoginPath(callbackUrl));
  }

  // ── BLOCKLIST CHECK: Kick blocked users out of protected pages ──
  try {
    const [userBlocked, emailBlocked] = await Promise.all([
      isUserBlocked(session.user.id),
      session.user.email
        ? isEmailBlocked(session.user.email)
        : Promise.resolve(false),
    ]);

    if (userBlocked || emailBlocked) {
      redirect('/login?error=blocked');
    }
  } catch {
    // If blocklist check fails, allow through (fail-open)
  }

  return session;
}

export async function requireUserId(callbackUrl = '/resumes') {
  const session = await requireSession(callbackUrl);
  return session.user.id;
}