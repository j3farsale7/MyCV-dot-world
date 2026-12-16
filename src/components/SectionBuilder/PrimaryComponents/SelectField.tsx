'use client';

import type { SelectHTMLAttributes } from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import styles from './PrimaryComponents.module.css';

type SelectOption = {
  label: string;
  value: string;
};

type Props = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  'value' | 'onChange'
> & {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  wrapperClassName?: string;
  selectClassName?: string;
};

export default function SelectField({
  value,
  options,
  onChange,
  placeholder,
  wrapperClassName,
  selectClassName,
  ...selectProps
}: Props) {
  return (
    <div className={cx(styles.primaryRoot, styles.fieldWrapper, wrapperClassName)}>
      <select
        {...selectProps}
        value={value}
        className={cx(styles.select, selectClassName)}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}

        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}