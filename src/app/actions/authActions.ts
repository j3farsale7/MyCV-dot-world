// src/app/actions/authActions.ts
'use server';

import { signOut } from '@/auth';
import { auth } from '@/auth';
import { invalidateUserSessions } from '@/lib/accountAuth';

export async function logoutAction() {
  const session = await auth();
  if (session?.user?.id) {
    try {
      // Invalidate all sessions for this user by incrementing tokenVersion
      await invalidateUserSessions(session.user.id);
    } catch (error) {
      console.error('Failed to invalidate sessions on logout:', error);
    }
  }
  await signOut({ redirectTo: '/' });
}