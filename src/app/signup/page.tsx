// src/app/signup/page.tsx
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import AppShell from '@/components/AppShell/AppShell';
import styles from '@/components/Auth/AuthPages.module.css';
import { SignupForm } from './SignupForm';

type SearchParamValue = string | string[] | null | undefined;
type Props = { searchParams?: Promise<{ error?: SearchParamValue }> };

function readSearchParam(value: SearchParamValue) {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function getSignupErrorMessage(errorCode: string) {
    switch (errorCode) {
    case 'invalid-email':
      return 'Enter a valid email address.';
    case 'password-mismatch':
      return 'Passwords do not match.';
    case 'weak-password':
      return 'Password must be at least 10 characters and include uppercase, lowercase, number, and special character. No sequential patterns allowed.';
    case 'terms-not-agreed':
      return 'You must agree to the terms of use to continue.';
    case 'email-taken':
      return 'An account with this email already exists. Please sign in or reset your password.';
    case 'rate-limited':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'service-unavailable':
      return 'A network or service timeout occurred. Please check your connection and try again.';
    case 'blocked':
      return 'This email address has been blocked and cannot be used to create an account.';
    case 'email-rate-limited':
      return 'Too many emails sent to this address today. Please wait until tomorrow.';
    case 'ip-rate-limited':
      return 'Too many requests from your network today. Please wait until tomorrow.';
    case 'unknown':
    default:
      return 'Could not create the account. Please try again.';
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function SignupPage({ searchParams }: Props) {
  const session = await auth();
  const resolved = await searchParams;
  const errorCode = readSearchParam(resolved?.error);
  if (session?.user) redirect('/resumes');
  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.card}>
          <div className={styles.brand}>
            <span className={styles.logoMark}>CV</span>
            <div>
              <h1 className={styles.title}>Create your Resume Builder account</h1>
              <p className={styles.description}>
                Use an email and password. We will send a verification link.
              </p>
            </div>
          </div>
          {errorCode && (
            <div className={styles.errorNotice}>
              <h2>Signup problem</h2>
              <p>{getSignupErrorMessage(errorCode)}</p>
            </div>
          )}
          <SignupForm />
        </section>
      </main>
    </AppShell>
  );
}