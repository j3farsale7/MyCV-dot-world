'use client';

import type { DateRow } from '@/components/ResumeData/resumeTypes';
import {
  CheckboxField,
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: DateRow;
  onChange: (row: DateRow) => void;
  onRemove?: () => void;
};

export default function DateRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateField<K extends keyof DateRow>(
    field: K,
    value: DateRow[K]
  ) {
    onChange({
      ...row,
      [field]: value,
    });
  }

  const editor = (
    <div className={styles.dateGrid}>
      <TextInputField
        type="month"
        value={row.from}
        placeholder={row.fromPlaceholder ?? 'From'}
        onChange={(value) => updateField('from', value)}
      />

      {!row.present && (
        <TextInputField
          type="month"
          value={row.until}
          placeholder={row.untilPlaceholder ?? 'Until'}
          onChange={(value) => updateField('until', value)}
        />
      )}

      <CheckboxField
        checked={row.present}
        label={row.presentLabel ?? 'Present'}
        onChange={(checked) => {
          onChange({
            ...row,
            present: checked,
            until: checked ? '' : row.until,
          });
        }}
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
        
        ariaLabel="Remove date row"
        onClick={onRemove}
      />
    </div>
  );
}