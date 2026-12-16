// src/components/Turnstile/TurnstileModal.tsx
'use client';

import TurnstileWidget from './TurnstileWidget';
import styles from './TurnstileModal.module.css';

type Props = {
  purpose: string;
  onVerify: (token: string) => void;
  onError?: () => void;
};

export default function TurnstileModal({ purpose, onVerify, onError }: Props) {
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Security verification">
      <div className={styles.modal}>
        <div className={styles.icon}>🛡️</div>
        <h2 className={styles.title}>Security Check</h2>
        <p className={styles.purpose}>{purpose}</p>
        <div className={styles.widget}>
          <TurnstileWidget
            onVerify={onVerify}
            onError={onError}
            theme="auto"
            size="normal"
          />
        </div>
        <p className={styles.hint}>
          Please complete the verification to continue. This cannot be skipped.
        </p>
      </div>
    </div>
  );
}