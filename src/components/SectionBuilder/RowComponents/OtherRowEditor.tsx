'use client';

import type { OtherRow } from '@/components/ResumeData/resumeTypes';
import { RemoveButton } from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: OtherRow;
  onRemove?: () => void;
};

export default function OtherRowEditor({
  row,
  onRemove,
}: Props) {
  return (
    <div
      className={styles.rowEditor}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      <p className={styles.mutedNote}>
        Unsupported row type.
      </p>

      {onRemove && (
        <RemoveButton
          
          ariaLabel="Remove unsupported row"
          onClick={onRemove}
        />
      )}
    </div>
  );
}