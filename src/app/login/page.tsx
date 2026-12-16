// src/app/login/page.tsx
/* import Link from 'next/link'; */
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { getSafeCallbackUrl } from '@/lib/authRedirects';
import AppShell from '@/components/AppShell/AppShell';
import styles from '@/components/Auth/AuthPages.module.css';
import { LoginForm } from './LoginForm';

type SearchParamValue = string | string[] | null | undefined;
type Props = {
  searchParams?: Promise<{
    callbackUrl?: SearchParamValue;
    error?: SearchParamValue;
    verified?: SearchParamValue;
    reset?: SearchParamValue;
  }>;
};

function readSearchParam(value: SearchParamValue) {
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

function getMessage(code: string): string {
  switch (code) {
    case 'invalid': return 'Invalid email or password. Please try again.';
    case 'blocked': return 'Your account has been blocked. If you believe this is an error, please contact the administrator.';
    case 'AccessDenied': return 'Access denied. Please check your credentials.';
    case 'captcha-failed': return 'CAPTCHA verification failed. Please try again.';
    default: return 'Something went wrong. Please try again.';
  }
}

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function LoginPage({ searchParams }: Props) {
  const session = await auth();
  const resolvedSearchParams = await searchParams;
  const callbackUrl = getSafeCallbackUrl(readSearchParam(resolvedSearchParams?.callbackUrl));
  const errorCode = readSearchParam(resolvedSearchParams?.error);

  if (session?.user && errorCode !== 'blocked' && errorCode !== 'AccessDenied') {
    redirect(callbackUrl);
  }

  const verified = readSearchParam(resolvedSearchParams?.verified) === '1';
  const reset = readSearchParam(resolvedSearchParams?.reset) === '1';

  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.card}>
          <div className={styles.brand}>
            <span className={styles.logoMark}>CV</span>
            <div>
              <h1 className={styles.title}>Sign in to Resume Builder</h1>
              <p className={styles.description}>
                Sign in with the email and password you used when creating your account.
              </p>
            </div>
          </div>
          {verified && (
            <div className={styles.notice}>
              <h2>Email verified</h2>
              <p>Your account is ready. You can sign in now.</p>
            </div>
          )}
          {reset && (
            <div className={styles.notice}>
              <h2>Password updated</h2>
              <p>Your password was reset. Sign in with your new password.</p>
            </div>
          )}
          {errorCode && (
            <div className={styles.errorNotice}>
              <h2>Sign-in problem</h2>
              <p>{getMessage(errorCode)}</p>
            </div>
          )}
          <LoginForm callbackUrl={callbackUrl} />
        </section>
      </main>
    </AppShell>
  );
}