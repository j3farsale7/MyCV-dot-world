'use client';
import { useState, useEffect, useTransition } from 'react';
import { resendVerificationAction } from '@/app/actions/accountActions';
import styles from '@/components/Auth/AuthPages.module.css';

/* type Props = {
  error?: string;
}; */

export function ResendForm(/* { error }: Props */) {
  const [cooldown, setCooldown] = useState(0);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function handleResend(formData: FormData) {
    startTransition(() => {
      resendVerificationAction(formData);
      setCooldown(60);
    });
  }

  return (
    <form className={styles.form} action={handleResend}>
      <label className={styles.field}>
        <span>Resend verification email</span>
        <input
          name="email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          required
          disabled={isPending || cooldown > 0}
        />
      </label>
      <button
        type="submit"
        className={styles.secondaryButton}
        disabled={isPending || cooldown > 0}
      >
        {isPending ? 'Sending...' : cooldown > 0 ? `Resend (${cooldown}s)` : 'Resend verification'}
      </button>
    </form>
  );
}