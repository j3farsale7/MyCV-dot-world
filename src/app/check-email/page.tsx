// src/app/check-email/page.tsx
import Link from 'next/link';
import AppShell from '@/components/AppShell/AppShell';
import styles from '@/components/Auth/AuthPages.module.css';
import { ResendForm } from './ResendForm';

type SearchParamValue = string | string[] | null | undefined;

type Props = {
  searchParams?: Promise<{
    type?: SearchParamValue;
    error?: SearchParamValue;
  }>;
};

function readSearchParam(value: SearchParamValue) {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function getErrorMessage(code: string) {
  switch (code) {
    case 'email-rate-limited': return 'Too many emails sent to this address today. Please wait until tomorrow.';
    case 'ip-rate-limited': return 'Too many requests from your network today. Please wait until tomorrow.';
    case 'account-verified': return 'This account is already verified. You can sign in now.';
    default: return 'Something went wrong. Please try again later.';
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function CheckEmailPage({ searchParams }: Props) {
  const resolvedSearchParams = await searchParams;
  const type = readSearchParam(resolvedSearchParams?.type);
  const error = readSearchParam(resolvedSearchParams?.error);
  const isReset = type === 'reset';

  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.card}>
          <div className={styles.brand}>
            <span className={styles.logoMark}>CV</span>
            <div>
              <h1 className={styles.title}>Check your email</h1>
              <p className={styles.description}>
                {isReset
                  ? 'If that email belongs to a verified account, we sent a password reset link.'
                  : 'If the account can be created or verified, we sent a verification link.'}
              </p>
            </div>
          </div>

          {error && (
            <div className={styles.errorNotice}>
              <h2>Limit reached</h2>
              <p>{getErrorMessage(error)}</p>
            </div>
          )}

          <div className={styles.notice}>
            <h2>Inbox or spam folder</h2>
            <p>
              Open the link in the email.
            </p>
          </div>

          {/* Removed the error={error} prop since ResendForm no longer accepts it */}
          {!isReset && <ResendForm />}

          <div className={styles.footerActions}>
            <Link href="/login">Back to sign in</Link>
            <Link href="/signup">Create another account</Link>
          </div>
        </section>
      </main>
    </AppShell>
  );
}