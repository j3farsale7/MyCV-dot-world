'use client';

import { useState } from 'react';
import type { TagsRow } from '@/components/ResumeData/resumeTypes';
import { RemoveButton } from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: TagsRow;
  onChange: (row: TagsRow) => void;
  onRemove?: () => void;
};

export default function TagsRowEditor({ row, onChange, onRemove }: Props) {
  const [inputValue, setInputValue] = useState<string>(
    (row.tags ?? []).join(', ')
  );

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const rawValue = e.target.value;
    setInputValue(rawValue);

    const tags = rawValue
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    onChange({ ...row, tags });
  }

  const editor = (
    <div className={styles.tagsEditor}>
      <input
        type="text"
        value={inputValue}
        placeholder="e.g. React, Node.js, TypeScript"
        className={styles.tagsInputField}
        onChange={handleInputChange}
      />
    </div>
  );

  if (!onRemove) {
    return (
      <div className={styles.rowEditor} data-row-id={row.id} data-row-type={row.type}>
        {editor}
      </div>
    );
  }

  return (
    <div className={`${styles.rowEditor} ${styles.rowWithRemove}`} data-row-id={row.id} data-row-type={row.type}>
      {editor}
      <RemoveButton ariaLabel="Remove tags row" onClick={onRemove} />
    </div>
  );
}