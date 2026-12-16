// src/app/reset-password/[token]/page.tsx
import Link from 'next/link';
import AppShell from '@/components/AppShell/AppShell';
import styles from '@/components/Auth/AuthPages.module.css';
import { ResetPasswordForm } from './ResetPasswordForm';

type SearchParamValue = string | string[] | null | undefined;
type Props = {
  params: Promise<{
    token: string;
  }>;
  searchParams?: Promise<{
    error?: SearchParamValue;
  }>;
};

function readSearchParam(value: SearchParamValue) {
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

function getResetErrorMessage(errorCode: string) {
  if (errorCode === 'password-mismatch') {
    return 'Passwords do not match.';
  }
  if (errorCode === 'weak-password') {
    return 'Password must be at least 10 characters and include uppercase, lowercase, number, and special character. No sequential patterns allowed.';
  }
  if (errorCode === 'expired-reset-token') {
    return 'This reset link has expired. Request a new one.';
  }
  if (errorCode === 'invalid-reset-token') {
    return 'This reset link is invalid or has already been used.';
  }
  if (errorCode === 'captcha-failed') {
    return 'CAPTCHA verification failed. Please try again.';
  }
  if (errorCode) {
    return 'Could not reset the password. Please try again.';
  }
  return '';
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function ResetPasswordPage({
  params,
  searchParams,
}: Props) {
  const { token } = await params;
  const resolvedSearchParams = await searchParams;
  const errorCode = readSearchParam(resolvedSearchParams?.error);

  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.card}>
          <div className={styles.brand}>
            <span className={styles.logoMark}>CV</span>
            <div>
              <h1 className={styles.title}>
                Choose a new password
              </h1>
              <p className={styles.description}>
                 Minimum 10 characters. Must include uppercase, lowercase, number, and special character. No sequential patterns (e.g., abcd, 1234).
              </p>
            </div>
          </div>
          {errorCode && (
            <div className={styles.errorNotice}>
              <h2>Reset problem</h2>
              <p>{getResetErrorMessage(errorCode)}</p>
            </div>
          )}
          <ResetPasswordForm token={token} />
          <div className={styles.footerActions}>
            <Link href="/login">
              Back to sign in
            </Link>
            <Link href="/forgot-password">
              Request a new reset link
            </Link>
          </div>
        </section>
      </main>
    </AppShell>
  );
}