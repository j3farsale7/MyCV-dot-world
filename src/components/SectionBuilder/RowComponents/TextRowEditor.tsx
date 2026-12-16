'use client';

import type { TextRow } from '@/components/ResumeData/resumeTypes';
import {
  RemoveButton,
  TextareaField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: TextRow;
  onChange: (row: TextRow) => void;
  onRemove?: () => void;
};

export default function TextRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  const editor = (
    <div className={styles.textGrid}>
      <TextareaField
        value={row.text}
        placeholder={row.placeholder ?? 'Write text...'}
        rows={4}
        onChange={(value) =>
          onChange({
            ...row,
            text: value,
          })
        }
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
        
        ariaLabel="Remove text row"
        onClick={onRemove}
      />
    </div>
  );
}