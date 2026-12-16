'use client';

import { createClientId } from '@/utils/createClientId';
import { scrollAndFocus } from '@/utils/scrollAndFocus';
import type {
  ContactRow,
  LinkItem,
} from '@/components/ResumeData/resumeTypes';
import {
  AddButton,
  RemoveButton,
  TextInputField,
} from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: ContactRow;
  onChange: (row: ContactRow) => void;
  onRemove?: () => void;
};

function createEmptyContactLink(): LinkItem {
  return {
    id: createClientId('contact-link'),
    label: '',
    url: '',
  };
}

export default function ContactRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateField<K extends keyof ContactRow>(
    field: K,
    value: ContactRow[K]
  ) {
    onChange({
      ...row,
      [field]: value,
    });
  }

  function updateLink(linkId: string, field: keyof LinkItem, value: string) {
    onChange({
      ...row,
      links: row.links.map((link) =>
        link.id === linkId
          ? {
              ...link,
              [field]: value,
            }
          : link
      ),
    });
  }

  function addLink() {
    const newLink = createEmptyContactLink();

    onChange({
      ...row,
      links: [...row.links, newLink],
    });

    scrollAndFocus(`contact-link-${newLink.id}`);
  }

  function removeLink(linkId: string) {
    onChange({
      ...row,
      links: row.links.filter((link) => link.id !== linkId),
    });
  }

  const editor = (
    <>
      <div className={styles.contactGrid}>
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

        <TextInputField
          value={row.phone}
          placeholder="Phone"
          onChange={(value) => updateField('phone', value)}
        />

        <TextInputField
          type="email"
          value={row.email}
          placeholder="Email"
          onChange={(value) => updateField('email', value)}
        />
      </div>

      <div className={styles.contactLinks}>
        {row.links.map((link, index) => (
          <div
            key={link.id}
            data-focus-id={`contact-link-${link.id}`}
            className={styles.contactLinkRow}
          >
            <TextInputField
              value={link.label}
              placeholder={`Link ${index + 1} label`}
              onChange={(value) => updateLink(link.id, 'label', value)}
            />

            <TextInputField
              type="url"
              value={link.url}
              placeholder={`Link ${index + 1} URL`}
              onChange={(value) => updateLink(link.id, 'url', value)}
            />

            <RemoveButton
              
              ariaLabel={`Remove link ${index + 1}`}
              onClick={() => removeLink(link.id)}
            />
          </div>
        ))}

        <AddButton onClick={addLink}>
          + Link
        </AddButton>
      </div>
    </>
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
      <div>{editor}</div>

      <RemoveButton
        
        ariaLabel="Remove contact row"
        onClick={onRemove}
      />
    </div>
  );
}