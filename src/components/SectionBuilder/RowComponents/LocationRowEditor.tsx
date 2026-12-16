'use client';

import type { LocationRow } from '@/components/ResumeData/resumeTypes';
import {
  CheckboxField,
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: LocationRow;
  onChange: (row: LocationRow) => void;
  onRemove?: () => void;
};

export default function LocationRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateField<K extends keyof LocationRow>(
    field: K,
    value: LocationRow[K]
  ) {
    onChange({
      ...row,
      [field]: value,
    });
  }

  const editor = (
    <div className={styles.locationGrid}>
      {!row.remote && (
        <>
          <TextInputField
            value={row.city}
            placeholder="City"
            onChange={(value) => updateField('city', value)}
          />

          <TextInputField
            value={row.state}
            placeholder="State"
            onChange={(value) => updateField('state', value)}
          />

          <TextInputField
            value={row.country}
            placeholder="Country"
            onChange={(value) => updateField('country', value)}
          />
        </>
      )}

      {row.showRemoteToggle && (
        <CheckboxField
          checked={row.remote}
          label="Remote"
          onChange={(checked) => {
            onChange({
              ...row,
              remote: checked,
              city: checked ? '' : row.city,
              state: checked ? '' : row.state,
              country: checked ? '' : row.country,
            });
          }}
        />
      )}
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
        
        ariaLabel="Remove location row"
        onClick={onRemove}
      />
    </div>
  );
}