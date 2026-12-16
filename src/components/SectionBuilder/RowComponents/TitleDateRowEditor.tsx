'use client';

import type { TitleDateRow } from '@/components/ResumeData/resumeTypes';
import {
  CheckboxField,
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: TitleDateRow;
  onChange: (row: TitleDateRow) => void;
  onRemove?: () => void;
};

export default function TitleDateRowEditor({ row, onChange, onRemove }: Props) {
  const editor = (
    <div className={styles.titleDateGrid}>
      <TextInputField
        value={row.title}
        placeholder={row.titlePlaceholder || 'Title'}
        onChange={(value) => onChange({ ...row, title: value })}
      />
      <div className={styles.dateGrid}>
        <TextInputField
          type="month"
          value={row.dateFrom}
          placeholder={row.dateFromPlaceholder || 'From'}
          onChange={(value) => onChange({ ...row, dateFrom: value })}
        />
        {!row.present && (
          <TextInputField
            type="month"
            value={row.dateUntil}
            placeholder={row.dateUntilPlaceholder || 'Until'}
            onChange={(value) => onChange({ ...row, dateUntil: value })}
          />
        )}
        <CheckboxField
          checked={row.present}
          label={row.presentLabel || 'Present'}
          onChange={(checked) => onChange({ ...row, present: checked, dateUntil: checked ? '' : row.dateUntil })}
        />
      </div>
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
      <RemoveButton ariaLabel="Remove title & date row" onClick={onRemove} />
    </div>
  );
}