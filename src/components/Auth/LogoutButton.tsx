'use client';

import { useTransition } from 'react';
import { logoutAction } from '@/app/actions/authActions';
import styles from './LogoutButton.module.css';

type Props = {
  className?: string;
};

export default function LogoutButton({ className }: Props) {
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      className={className ?? styles.button}
      disabled={isPending}
      onClick={() => {
        startTransition(() => {
          void logoutAction();
        });
      }}
    >
      {isPending ? 'Signing out...' : 'Sign out'}
    </button>
  );
}
