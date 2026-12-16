'use client';

import type {
  LanguageLevel,
  LanguageRow,
} from '@/components/ResumeData/resumeTypes';
import {
  languageLevelOptions,
} from '@/components/ResumeData/resumeTypes';
import {
  RemoveButton,
  SelectField,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: LanguageRow;
  onChange: (row: LanguageRow) => void;
  onRemove?: () => void;
};

export default function LanguageRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateField<K extends keyof LanguageRow>(
    field: K,
    value: LanguageRow[K]
  ) {
    onChange({
      ...row,
      [field]: value,
    });
  }

  const editor = (
    <div className={styles.languageGrid}>
      <TextInputField
        value={row.name}
        placeholder="Language"
        onChange={(value) => updateField('name', value)}
      />

      <SelectField
        value={row.level}
        options={languageLevelOptions}
        placeholder="Level"
        onChange={(value) => updateField('level', value as LanguageLevel)}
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
        
        ariaLabel="Remove language row"
        onClick={onRemove}
      />
    </div>
  );
}