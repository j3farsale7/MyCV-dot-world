'use client';

import type { TitleRow } from '@/components/ResumeData/resumeTypes';
import {
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: TitleRow;
  onChange: (row: TitleRow) => void;
  onRemove?: () => void;
};

export default function TitleRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateField<K extends keyof TitleRow>(
    field: K,
    value: TitleRow[K]
  ) {
    onChange({
      ...row,
      [field]: value,
    });
  }

  const editor = (
    <div className={styles.titleGrid}>
      <TextInputField
        value={row.primary}
        placeholder={row.primaryPlaceholder ?? 'Primary title'}
        variant="heading"
        onChange={(value) => updateField('primary', value)}
      />

      <TextInputField
        value={row.secondary}
        placeholder={row.secondaryPlaceholder ?? 'Secondary title'}
        variant="heading"
        onChange={(value) => updateField('secondary', value)}
      />
    </div>
  );

  if (!onRemove) {
    return (
      <div
        className={styles.rowEditor}
        data-row-id={row.id}
        data-row-type={row.type}
      >
        {editor}
      </div>
    );
  }

  return (
    <div
      className={`${styles.rowEditor} ${styles.rowWithRemove}`}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {editor}

      <RemoveButton
        
        ariaLabel="Remove title row"
        onClick={onRemove}
      />
    </div>
  );
}