// src/auth.ts
import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import {
  authenticatePasswordUser,
  consumeEmailVerificationTokenForSignIn,
} from '@/lib/accountAuth';
import { isEmailBlocked, isUserBlocked } from '@/lib/blocklist';
import { getMongoDb } from '@/lib/mongodb';

function readCredentialValue(value: unknown) {
  return typeof value === 'string' ? value : '';
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  providers: [
    Credentials({
      name: 'Email and password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        verificationToken: { label: 'Verification token', type: 'text' },
      },
      async authorize(credentials) {
        const verificationToken = readCredentialValue(credentials?.verificationToken).trim();
        if (verificationToken) {
          return consumeEmailVerificationTokenForSignIn(verificationToken);
        }

        const email = readCredentialValue(credentials?.email).trim().toLowerCase();
        const password = readCredentialValue(credentials?.password);
        if (!email || !password) {
          return null;
        }
        return authenticatePasswordUser({ email, password });
      },
    }),
  ],
  pages: {
    signIn: '/login',
    error: '/login',
  },
  trustHost: true,
  callbacks: {
    async signIn({ user }) {
      try {
        if (user?.email) {
          const emailBlocked = await isEmailBlocked(user.email);
          if (emailBlocked) return false;
        }
        if (user?.id) {
          const userBlocked = await isUserBlocked(user.id);
          if (userBlocked) return false;
        }
      } catch {
        // Fail-open
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.tokenVersion = (user as { tokenVersion?: number }).tokenVersion ?? 0;
        token.issuedAt = Math.floor(Date.now() / 1000);
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && typeof token.id === 'string') {
        session.user.id = token.id;
      }
      if (session.user && typeof token.email === 'string') {
        session.user.email = token.email;
      }

      // Validate token version against current user's tokenVersion
      if (token.id && token.tokenVersion !== undefined) {
        try {
          const db = await getMongoDb();
          const user = await db.collection('passwordUsers').findOne(
            { id: token.id },
            { projection: { tokenVersion: 1, lockedUntil: 1 } }
          );

          if (!user) return null as unknown as typeof session;

          const currentVersion = user.tokenVersion ?? 0;
          if (token.tokenVersion !== currentVersion) {
            // Token is stale — session has been invalidated
            return null as unknown as typeof session;
          }

          // Check if account is locked
          if (user.lockedUntil) {
            const lockedUntilDate = new Date(user.lockedUntil);
            if (lockedUntilDate.getTime() > Date.now()) {
              return null as unknown as typeof session;
            }
          }
        } catch {
          // Fail-open on DB errors
        }
      }

      return session;
    },
  },
});