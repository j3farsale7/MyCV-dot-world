'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Application Error:', error);
  }, [error]);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      textAlign: 'center',
      padding: '20px',
      background: 'var(--bg-primary, #f5f5f7)',
      color: 'var(--text-primary, #1d1d1f)',
    }}>
      <h1 style={{ fontSize: '72px', marginBottom: '16px', fontWeight: '800', lineHeight: 1 }}>
        ⚠️
      </h1>
      <h2 style={{ fontSize: '28px', marginBottom: '12px', fontWeight: '700' }}>
        Connection Lost or Unexpected Error
      </h2>
      <p style={{ fontSize: '18px', marginBottom: '32px', color: 'var(--text-secondary, #6e6e73)', maxWidth: '400px', lineHeight: 1.5 }}>
        {error.message || 'We could not reach the server. Your recent changes have been saved locally to your browser.'}
      </p>
      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={reset}
          style={{
            padding: '14px 28px',
            backgroundColor: 'var(--primary, #0071e3)',
            color: 'white',
            border: 'none',
            borderRadius: '999px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer',
            boxShadow: '0 4px 12px rgba(0, 113, 227, 0.2)',
          }}
        >
          Try again
        </button>
        <Link href="/" style={{
          padding: '14px 28px',
          backgroundColor: 'transparent',
          color: 'var(--primary, #0071e3)',
          textDecoration: 'none',
          border: '1px solid var(--primary, #0071e3)',
          borderRadius: '999px',
          fontSize: '16px',
          fontWeight: '600',
        }}>
          Go back home
        </Link>
      </div>
    </div>
  );
}