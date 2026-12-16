// src/app/forgot-password/ForgotPasswordForm.tsx
'use client';

import { useTransition } from 'react';
import { requestPasswordResetAction } from '@/app/actions/accountActions';
import { useTurnstile } from '@/contexts/TurnstileContext';
import styles from '@/components/Auth/AuthPages.module.css';

export function ForgotPasswordForm() {
  const [isPending, startTransition] = useTransition();
  const { requestChallenge } = useTurnstile();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      const token = await requestChallenge('Please verify to request a password reset.');
      formData.append('turnstileToken', token);
    } catch {
      return; // User cancelled or challenge failed
    }

    startTransition(() => {
      requestPasswordResetAction(formData);
    });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label className={styles.field}>
        <span>Email address</span>
        <input
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
          disabled={isPending}
        />
      </label>
      <button type="submit" className={styles.submitButton} disabled={isPending}>
        {isPending ? 'Sending...' : 'Send reset link'}
      </button>
    </form>
  );
}