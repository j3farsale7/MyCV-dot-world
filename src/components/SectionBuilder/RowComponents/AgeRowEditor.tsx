// src/components/SectionBuilder/RowComponents/AgeRowEditor.tsx
'use client';

import type { AgeRow } from '@/components/ResumeData/resumeTypes';
import {
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import Button from '@/components/CoreComponents/Button';
import styles from './RowEditors.module.css';

type Props = {
  row: AgeRow;
  onChange: (row: AgeRow) => void;
  onRemove?: () => void;
};

export default function AgeRowEditor({ row, onChange, onRemove }: Props) {
  // Treat undefined as true (visible) so the button works correctly on the first click
  const isVisibleInResume = row.visible !== false;

  const handleToggleVisibility = () => {
    onChange({
      ...row,
      visible: !isVisibleInResume,
    });
  };

  return (
    <div
      className={`${styles.rowEditor} ${styles.rowWithRemove}`}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {/* Input is ALWAYS visible in the editor */}
      <div className={styles.ageGrid}>
        <TextInputField
          type="number"
          inputMode="numeric"
          min={0}
          step={1}
          value={row.age}
          placeholder="Age"
          onChange={(value) => onChange({ ...row, age: value })}
        />
      </div>

      {/* Button controls visibility in the final PDF/Resume output */}
      <Button
        type="button"
        variant={isVisibleInResume ? 'success' : 'danger'}
        size="compact"
        onClick={handleToggleVisibility}
      >
        {isVisibleInResume ? 'Hide Age' : 'Show Age (⚠️)'}
      </Button>

      {onRemove && (
        <RemoveButton
          ariaLabel="Remove age row"
          onClick={onRemove}
        />
      )}
    </div>
  );
}