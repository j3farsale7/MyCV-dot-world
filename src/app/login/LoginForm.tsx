// src/app/login/LoginForm.tsx
'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { loginWithPasswordAction } from '@/app/actions/accountActions';
import { useTurnstile } from '@/contexts/TurnstileContext';
import styles from '@/components/Auth/AuthPages.module.css';
import { Eye, EyeOff } from 'lucide-react';

type Props = {
  callbackUrl: string;
};

export function LoginForm({ callbackUrl }: Props) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { requestChallenge } = useTurnstile();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    
    const formData = new FormData(e.currentTarget);

    try {
      const token = await requestChallenge('Please verify to sign in to your account.');
      formData.append('turnstileToken', token);
    } catch {
      setError('Verification cancelled. Please try again.');
      return;
    }

    startTransition(() => {
      loginWithPasswordAction(formData);
    });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      {error && <div className={styles.errorNotice}><p>{error}</p></div>}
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
<label className={styles.field}>
  <span>Password</span>
  <PasswordInput
    name="password"
    placeholder="Your password"
    autoComplete="current-password"
    required
    disabled={isPending}
  />
</label>
      <button type="submit" className={styles.submitButton} disabled={isPending}>
        {isPending ? 'Signing in...' : 'Sign in'}
      </button>
      <div className={styles.footerActions}>
        <Link href="/forgot-password">Forgot password?</Link>
        <Link href="/signup">Create account</Link>
      </div>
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