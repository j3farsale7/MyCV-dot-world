'use client';

import type {
  InputHTMLAttributes,
  ReactNode,
} from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import styles from './PrimaryComponents.module.css';

type Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'checked' | 'onChange'
> & {
  checked: boolean;
  label: ReactNode;
  onChange: (checked: boolean) => void;
  wrapperClassName?: string;
  labelClassName?: string;
};

export default function CheckboxField({
  checked,
  label,
  onChange,
  wrapperClassName,
  labelClassName,
  ...inputProps
}: Props) {
  return (
    <div className={cx(styles.primaryRoot, wrapperClassName)}>
      <label className={cx(styles.checkboxLabel, labelClassName)}>
        <input
          {...inputProps}
          type="checkbox"
          checked={checked}
          className={styles.checkbox}
          onChange={(event) => onChange(event.target.checked)}
        />

        <span>{label}</span>
      </label>
    </div>
  );
}