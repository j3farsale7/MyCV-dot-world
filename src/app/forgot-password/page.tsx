// src/app/forgot-password/page.tsx
import Link from 'next/link';
import AppShell from '@/components/AppShell/AppShell';
import styles from '@/components/Auth/AuthPages.module.css';
import { ForgotPasswordForm } from './ForgotPasswordForm';

type SearchParamValue = string | string[] | null | undefined;
type Props = {
  searchParams?: Promise<{ error?: SearchParamValue }>;
};

function readSearchParam(value: SearchParamValue) {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function getErrorMessage(code: string) {
  switch (code) {
    case 'email-rate-limited':
      return 'Too many emails sent to this address today. Please wait until tomorrow.';
    case 'ip-rate-limited':
      return 'Too many requests from your network today. Please wait until tomorrow.';
    case 'account-not-found':
      return 'No verified account found with this email.';
    case 'blocked':
      return 'This email address has been blocked.';
    case 'captcha-failed':
      return 'CAPTCHA verification failed. Please try again.';
    default:
      return 'Could not process your request. Please try again.';
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function ForgotPasswordPage({ searchParams }: Props) {
  const resolvedSearchParams = await searchParams;
  const error = readSearchParam(resolvedSearchParams?.error);

  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.card}>
          <div className={styles.brand}>
            <span className={styles.logoMark}>CV</span>
            <div>
              <h1 className={styles.title}>Reset your password</h1>
              <p className={styles.description}>
                Enter your account email. If it belongs to a verified account,
                we will send a reset link.
              </p>
            </div>
          </div>
          {error && (
            <div className={styles.errorNotice}>
              <h2>Request limited</h2>
              <p>{getErrorMessage(error)}</p>
            </div>
          )}
          <ForgotPasswordForm />
          <div className={styles.footerActions}>
            <Link href="/login">Back to sign in</Link>
            <Link href="/signup">Create account</Link>
          </div>
        </section>
      </main>
    </AppShell>
  );
}