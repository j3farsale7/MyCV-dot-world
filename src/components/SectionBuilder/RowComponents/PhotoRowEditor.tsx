// src/components/SectionBuilder/RowComponents/PhotoRowEditor.tsx
'use client';
import type { PhotoRow, PhotoSize } from '@/components/ResumeData/resumeTypes';
import {
  PhotoField,
  RemoveButton,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: PhotoRow;
  onChange: (row: PhotoRow) => void;
  onRemove?: () => void;
};

export default function PhotoRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  const editor = (
    <div className={styles.photoRowGrid}>
      <PhotoField
        src={row.src}
        size={row.size}
        onChange={(src) =>
          onChange({
            ...row,
            src,
          })
        }
        onSizeChange={(size: PhotoSize) =>
          onChange({
            ...row,
            size,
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
        
        ariaLabel="Remove photo row"
        onClick={onRemove}
      />
    </div>
  );
}