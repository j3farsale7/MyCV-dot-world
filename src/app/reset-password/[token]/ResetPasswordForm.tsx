// src/app/reset-password/[token]/ResetPasswordForm.tsx
'use client';

import { useState, useTransition } from 'react';
import { resetPasswordAction } from '@/app/actions/accountActions';
import { useTurnstile } from '@/contexts/TurnstileContext';
import styles from '@/components/Auth/AuthPages.module.css';
import { Eye, EyeOff } from 'lucide-react';

type Props = {
  token: string;
};

export function ResetPasswordForm({ token }: Props) {
  const [isPending, startTransition] = useTransition();
  const { requestChallenge } = useTurnstile();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    try {
      const challengeToken = await requestChallenge('Please verify to reset your password.');
      formData.append('turnstileToken', challengeToken);
    } catch {
      return; // User cancelled or challenge failed
    }

    startTransition(() => {
      resetPasswordAction(formData);
    });
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <input type="hidden" name="token" value={token} />
<label className={styles.field}>
  <span>New password</span>
  <PasswordInput
    name="password"
    placeholder="At least 10 characters"
    autoComplete="new-password"
    minLength={8}
    required
    disabled={isPending}
  />
</label>
<label className={styles.field}>
  <span>Confirm new password</span>
  <PasswordInput
    name="confirmPassword"
    placeholder="Repeat your password"
    autoComplete="new-password"
    minLength={8}
    required
    disabled={isPending}
  />
</label>
      <button type="submit" className={styles.submitButton} disabled={isPending}>
        {isPending ? 'Resetting...' : 'Reset password'}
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