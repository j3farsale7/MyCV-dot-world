// src/components/CoreComponents/Button.tsx
'use client';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cx } from './classNames';
import styles from './CoreComponents.module.css';

export type ButtonVariant =
  | 'primary'
  | 'danger'
  | 'success'
  | 'outline-primary'
  | 'outline-danger'
  | 'outline-subtle';

export type ButtonSize = 'default' | 'compact' | 'icon';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  shakeOnHover?: boolean;
};

const variantClassNames: Record<ButtonVariant, string> = {
  primary: styles.primaryButton,
  danger: styles.dangerButton,
  success: styles.successButton,
  'outline-primary': styles.outlinePrimaryButton,
  'outline-danger': styles.outlineDangerButton,
  'outline-subtle': styles.outlineSubtleButton,
};

export default function Button({
  variant = 'primary',
  size = 'default',
  icon,
  shakeOnHover = false,
  className,
  type = 'button',
  children,
  ...buttonProps
}: Props) {
  const isCompact = size === 'compact';
  const isIcon = size === 'icon';

  return (
    <button
      {...buttonProps}
      type={type}
      className={cx(
        styles.coreTheme,
        styles.controlButton,
        variantClassNames[variant],
        isCompact && styles.compactButton,
        isIcon && styles.iconOnlyButton,
        shakeOnHover && styles.shakeOnHover,
        className
      )}
    >
      {icon && (
        <span className={styles.buttonIcon} aria-hidden="true">
          {icon}
        </span>
      )}
      {children && <span className={styles.buttonLabel}>{children}</span>}
    </button>
  );
}