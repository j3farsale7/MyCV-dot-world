// src/app/challenge/ChallengeContent.tsx
'use client';

import { useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import TurnstileWidget from '@/components/Turnstile/TurnstileWidget';
import styles from './ChallengePage.module.css';

export default function ChallengeContent() {
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/';
  const [status, setStatus] = useState<'idle' | 'verifying' | 'error'>('idle');
  const [error, setError] = useState('');
  const [widgetKey, setWidgetKey] = useState(0);

  const handleVerify = useCallback(
    async (token: string) => {
      setStatus('verifying');
      setError('');

      try {
        const response = await fetch('/api/turnstile/verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });

        if (response.ok) {
          // Server set the cf_cleared cookie — go back to original URL
          // Use a hard navigation so the proxy re-evaluates with the new cookie
          window.location.href = nextUrl;
        } else {
          setStatus('error');
          setError('Verification failed. Please try again.');
          setWidgetKey((k) => k + 1);
        }
      } catch {
        setStatus('error');
        setError('Network error. Please check your connection and try again.');
        setWidgetKey((k) => k + 1);
      }
    },
    [nextUrl]
  );

  const handleError = useCallback(() => {
    setWidgetKey((k) => k + 1);
  }, []);

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.icon}>🛡️</div>
        <h1 className={styles.title}>Security Check</h1>
        <p className={styles.description}>
          We&apos;ve noticed a lot of requests from your network. Please
          verify you&apos;re human to continue — this will only take a moment.
        </p>
        <div className={styles.widget}>
          <TurnstileWidget
            key={widgetKey}
            onVerify={handleVerify}
            onError={handleError}
            theme="auto"
            size="normal"
          />
        </div>
        {status === 'verifying' && (
          <p className={styles.status}>Verifying…</p>
        )}
        {error && <p className={styles.error}>{error}</p>}
      </div>
    </main>
  );
}