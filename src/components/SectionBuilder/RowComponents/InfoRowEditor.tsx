'use client';

import type { InfoRow } from '@/components/ResumeData/resumeTypes';
import {
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: InfoRow;
  onChange: (row: InfoRow) => void;
  onRemove?: () => void;
};

export default function InfoRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateField<K extends keyof InfoRow>(
    field: K,
    value: InfoRow[K]
  ) {
    onChange({
      ...row,
      [field]: value,
    });
  }

  const editor = (
    <div className={styles.infoGrid}>
      <TextInputField
        value={row.label}
        placeholder="Label"
        variant="heading"
        onChange={(value) => updateField('label', value)}
      />

      <TextInputField
        value={row.value}
        placeholder="Value"
        onChange={(value) => updateField('value', value)}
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
        
        ariaLabel="Remove info row"
        onClick={onRemove}
      />
    </div>
  );
}