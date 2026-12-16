// src/components/SectionBuilder/RowComponents/NameRowEditor.tsx
'use client';
import type { NameRow } from '@/components/ResumeData/resumeTypes';
import {
  AddButton,
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import { Plus } from 'lucide-react';
import styles from './RowEditors.module.css';

type Props = {
  row: NameRow;
  onChange: (row: NameRow) => void;
  onRemove?: () => void;
};

export default function NameRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateField<K extends keyof NameRow>(
    field: K,
    value: NameRow[K]
  ) {
    onChange({
      ...row,
      [field]: value,
    });
  }

  function showMiddleName() {
    onChange({
      ...row,
      showMiddleName: true,
    });
  }

  function removeMiddleName() {
    onChange({
      ...row,
      middleName: '',
      showMiddleName: false,
    });
  }

  const editor = (
    <div
      className={
        row.showMiddleName
          ? styles.nameGrid
          : `${styles.nameGrid} ${styles.nameGridWithoutMiddle}`
      }
    >
      <TextInputField
        value={row.prefix}
        placeholder="Prefix"
        variant="heading"
        onChange={(value) => updateField('prefix', value)}
      />
      <TextInputField
        value={row.firstName}
        placeholder="First name"
        variant="heading"
        onChange={(value) => updateField('firstName', value)}
      />
      {row.showMiddleName ? (
        <div className={styles.middleNameField}>
          <TextInputField
            value={row.middleName}
            placeholder="Middle name"
            variant="heading"
            onChange={(value) => updateField('middleName', value)}
          />
          <RemoveButton
            icon="minus"
            ariaLabel="Remove middle name"
            onClick={removeMiddleName}
          />
        </div>
      ) : (
        <AddButton
          icon={<Plus size={14} />}
          onClick={showMiddleName}
        >
          Middle Name
        </AddButton>
      )}
      <TextInputField
        value={row.lastName}
        placeholder="Last name"
        variant="heading"
        onChange={(value) => updateField('lastName', value)}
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
      <div className={styles.rowEditorContent}>{editor}</div>
      
      {/* The RemoveButton MUST be here as the last child */}
      <RemoveButton
        ariaLabel="Remove [row name]"
        onClick={onRemove}
      />
    </div>
  );
}