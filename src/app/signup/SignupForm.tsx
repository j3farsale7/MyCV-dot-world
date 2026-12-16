// src/app/signup/SignupForm.tsx
'use client';

import Link from 'next/link';
import { useState, useEffect, useTransition } from 'react';
import { signupAction } from '@/app/actions/accountActions';
import { useTurnstile } from '@/contexts/TurnstileContext';
import styles from '@/components/Auth/AuthPages.module.css';
import { Eye, EyeOff } from 'lucide-react';

export function SignupForm() {
  const [isPending, startTransition] = useTransition();
  const [cooldown, setCooldown] = useState(0);
  const { requestChallenge } = useTurnstile();

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const isLocked = cooldown > 0;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      const token = await requestChallenge('Please verify to create your account.');
      formData.append('turnstileToken', token);
    } catch {
      return; // User cancelled or challenge failed
    }

    startTransition(() => {
      signupAction(formData);
      // Lock button for 60s immediately after submission to prevent spam
      setCooldown(5);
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
          disabled={isPending || isLocked}
        />
      </label>
<label className={styles.field}>
  <span>Password</span>
  <PasswordInput
    name="password"
    placeholder="At least 10 characters"
    autoComplete="new-password"
    minLength={8}
    required
    disabled={isPending || isLocked}
  />
</label>
<label className={styles.field}>
  <span>Confirm password</span>
  <PasswordInput
    name="confirmPassword"
    placeholder="Repeat your password"
    autoComplete="new-password"
    minLength={8}
    required
    disabled={isPending || isLocked}
  />
</label>
      <label className={styles.checkboxField}>
        <input
          type="checkbox"
          name="agreedToTerms"
          value="true"
          required
          disabled={isLocked}
        />
        <span>I agree to the <Link href="/terms" target="_blank">Terms of Use</Link></span>
      </label>
      <p className={styles.helperText}>
        Minimum 10 characters. Must include uppercase, lowercase, number, and special character. No sequential patterns (e.g., abcd, 1234).
      </p>
      <button
        type="submit"
        className={`${styles.submitButton} ${isLocked ? styles.lockedButton : ''}`}
        disabled={isPending || isLocked}
      >
        {isPending ? 'Creating account...' : isLocked ? `Wait (${cooldown}s)` : 'Create account'}
      </button>
    </form>
  );
}

function PasswordInput({
  name,
  placeholder,
  autoComplete,
  required,
  disabled,
  minLength,
}: {
  name: string;
  placeholder: string;
  autoComplete: string;
  required?: boolean;
  disabled?: boolean;
  minLength?: number;
}) {
  const [show, setShow] = useState(false);
  return (
    <div style={{ position: 'relative', width: '100%' }}>
      <input
        name={name}
        type={show ? 'text' : 'password'}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        disabled={disabled}
        minLength={minLength}
        style={{ paddingRight: '44px', width: '100%', boxSizing: 'border-box' }}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        style={{
          position: 'absolute',
          right: '12px',
          top: '50%',
          transform: 'translateY(-50%)',
          background: 'none',
          border: 'none',
          cursor: disabled ? 'not-allowed' : 'pointer',
          padding: '4px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--text-secondary, #6e6e73)',
          opacity: disabled ? 0.5 : 1,
        }}
        aria-label={show ? 'Hide password' : 'Show password'}
        tabIndex={-1}
        disabled={disabled}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}