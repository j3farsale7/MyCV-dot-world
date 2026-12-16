// src/app/admin/two-factor/TwoFactorForm.tsx
'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

export default function TwoFactorForm({ 
  adminEmail,
  isEnrollment = false,
}: { 
  adminEmail: string;
  isEnrollment?: boolean;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    startTransition(async () => {
      try {
        const endpoint = isEnrollment ? '/api/admin/totp-enroll' : '/api/admin/verify-totp';
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code }),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          router.push('/admin');
          router.refresh();
        } else {
          setError(data.error || 'Invalid code. Please try again.');
          setCode('');
        }
      } catch {
        setError('Network error. Please try again.');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div style={{ fontSize: '12px', color: 'var(--text-tertiary)', marginBottom: '4px' }}>
        Signed in as {adminEmail}
      </div>
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={6}
        value={code}
        onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
        placeholder="000000"
        autoFocus
        disabled={isPending}
        style={{
          width: '100%',
          boxSizing: 'border-box',
          padding: '14px',
          fontSize: '28px',
          fontWeight: 700,
          fontFamily: 'var(--font-mono)',
          letterSpacing: '0.5em',
          textAlign: 'center',
          border: '1px solid var(--border-default)',
          borderRadius: '12px',
          background: 'var(--bg-tertiary)',
          color: 'var(--text-primary)',
          outline: 'none',
        }}
      />
      {error && (
        <div style={{
          padding: '10px 14px',
          borderRadius: '8px',
          background: 'rgba(255, 59, 48, 0.08)',
          border: '1px solid rgba(255, 59, 48, 0.2)',
          color: 'var(--danger)',
          fontSize: '13px',
          fontWeight: 600,
        }}>
          {error}
        </div>
      )}
      <button
        type="submit"
        disabled={isPending || code.length !== 6}
        style={{
          padding: '12px',
          borderRadius: '999px',
          border: 'none',
          background: code.length === 6 ? 'var(--primary)' : 'var(--text-tertiary)',
          color: 'white',
          fontSize: '15px',
          fontWeight: 700,
          cursor: code.length === 6 && !isPending ? 'pointer' : 'not-allowed',
          opacity: isPending ? 0.7 : 1,
        }}
      >
        {isPending ? 'Verifying...' : (isEnrollment ? 'Complete Setup' : 'Verify & Continue')}
      </button>
    </form>
  );
}