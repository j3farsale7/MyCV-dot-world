'use client';

import type { SubtitleLocationRow } from '@/components/ResumeData/resumeTypes';
import {
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: SubtitleLocationRow;
  onChange: (row: SubtitleLocationRow) => void;
  onRemove?: () => void;
};

export default function SubtitleLocationRowEditor({ row, onChange, onRemove }: Props) {
  const editor = (
    <div className={styles.subtitleLocationGrid}>
      <TextInputField
        value={row.subtitle}
        placeholder={row.subtitlePlaceholder || 'Subtitle'}
        onChange={(value) => onChange({ ...row, subtitle: value })}
      />
      <TextInputField
        value={row.location}
        placeholder={row.locationPlaceholder || 'Location'}
        onChange={(value) => onChange({ ...row, location: value })}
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
      <RemoveButton ariaLabel="Remove subtitle & location row" onClick={onRemove} />
    </div>
  );
}