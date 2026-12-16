'use client';

import type { ReactNode } from 'react';
import { cx } from './classNames';
import coreStyles from './CoreComponents.module.css';
import styles from './Toggle.module.css';

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: ReactNode;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  ariaLabel?: string;
};

export default function Toggle({
  checked,
  onChange,
  label,
  disabled = false,
  className,
  labelClassName,
  ariaLabel,
}: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      className={cx(
        coreStyles.coreTheme,
        coreStyles.controlButton,
        styles.toggle,
        checked && styles.checked,
        className
      )}
      onClick={() => onChange(!checked)}
    >
      <span
        className={styles.track}
        aria-hidden="true"
      >
        <span className={styles.thumb} />
      </span>

      {label && (
        <span className={cx(styles.label, labelClassName)}>
          {label}
        </span>
      )}
    </button>
  );
}