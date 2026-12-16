'use client';

import { useId } from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import type { DividerMode } from './controlPanelTypes';
import styles from '../EditableResumeControlPanel.module.css';

type DividerOption = {
  value: DividerMode;
  label: string;
  description: string;
};

const dividerOptions: DividerOption[] = [
  {
    value: 'all',
    label: 'Show all',
    description: 'Show a divider after each section.',
  },
  {
    value: 'firstOnly',
    label: 'First only',
    description: 'Show only the first divider.',
  },
  {
    value: 'none',
    label: 'Hide all',
    description: 'Remove all section divider lines.',
  },
];

type Props = {
  value: DividerMode;
  onChange: (mode: DividerMode) => void;
};

export default function DividerModeControl({ value, onChange }: Props) {
  const groupName = useId();

  return (
    <section className={styles.group}>
      <header className={styles.groupHeader}>
        <h3 className={styles.groupTitle}>Section lines</h3>
        <p className={styles.groupDescription}>
          Control how dividers appear between resume sections.
        </p>
      </header>

      <fieldset className={styles.dividerFieldset}>
        <legend className={styles.visuallyHidden}>
          Section line display mode
        </legend>

        <div className={styles.dividerOptions}>
          {dividerOptions.map((option) => (
            <label
              key={option.value}
              className={cx(
                styles.dividerOption,
                value === option.value && styles.dividerOptionActive
              )}
            >
              <input
                type="radio"
                name={groupName}
                value={option.value}
                checked={value === option.value}
                className={styles.dividerRadio}
                onChange={() => onChange(option.value)}
              />

              <span className={styles.dividerOptionContent}>
                <span className={styles.dividerOptionLabel}>
                  {option.label}
                </span>

                <span className={styles.dividerOptionDescription}>
                  {option.description}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </section>
  );
}