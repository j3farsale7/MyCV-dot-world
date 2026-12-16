'use client';

import type { LinkRow } from '@/components/ResumeData/resumeTypes';
import {
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: LinkRow;
  onChange: (row: LinkRow) => void;
  onRemove?: () => void;
};

export default function LinkRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateField<K extends keyof LinkRow>(
    field: K,
    value: LinkRow[K]
  ) {
    onChange({
      ...row,
      [field]: value,
    });
  }

  const editor = (
    <div className={styles.linkGrid}>
      <TextInputField
        value={row.label}
        placeholder="Label"
        onChange={(value) => updateField('label', value)}
      />

      <TextInputField
        type="url"
        value={row.url}
        placeholder="URL"
        onChange={(value) => updateField('url', value)}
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
        
        ariaLabel="Remove link row"
        onClick={onRemove}
      />
    </div>
  );
}