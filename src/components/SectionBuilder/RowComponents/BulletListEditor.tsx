// src/components/SectionBuilder/RowComponents/BulletListEditor.tsx
'use client';
import { Plus, Minus } from 'lucide-react';
import { scrollAndFocus } from '@/utils/scrollAndFocus';
import type {
  BulletItem,
  BulletListRow,
} from '@/components/ResumeData/resumeTypes';
import { createEmptyBullet } from '@/components/ResumeData/createEmptyRow';
import { AddButton, RemoveButton } from '@/components/SectionBuilder/PrimaryComponents';
import styles from './RowEditors.module.css';

type Props = {
  row: BulletListRow;
  onChange: (row: BulletListRow) => void;
  onRemove?: () => void;
};

export default function BulletListEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  function updateBullet(bulletId: string, value: string) {
    onChange({
      ...row,
      bullets: row.bullets.map((bullet) =>
        bullet.id === bulletId
          ? {
              ...bullet,
              text: value,
            }
          : bullet
      ),
    });
  }

  function addBullet() {
    const newBullet: BulletItem = createEmptyBullet();
    onChange({
      ...row,
      bullets: [...row.bullets, newBullet],
    });
    scrollAndFocus(`bullet-${newBullet.id}`);
  }

  function removeBullet(bulletId: string) {
    onChange({
      ...row,
      bullets: row.bullets.filter((bullet) => bullet.id !== bulletId),
    });
  }

  const editor = (
    <div className={styles.bulletListEditor}>
      <ul className={styles.bulletEditorList}>
        {row.bullets.map((bullet) => (
          <li
            key={bullet.id}
            className={styles.bulletEditorItem}
            data-focus-id={`bullet-${bullet.id}`}
          >
            <div className={styles.bulletItemLayout}>
              <textarea
                value={bullet.text}
                placeholder="Add bullet point"
                rows={1}
                className={styles.bulletTextarea}
                onChange={(e) => updateBullet(bullet.id, e.target.value)}
              />
              <button
                type="button"
                className={styles.bulletRemoveButton}
                aria-label="Remove bullet"
                onClick={() => removeBullet(bullet.id)}
              >
                <Minus size={14} strokeWidth={2.5} />
              </button>
            </div>
          </li>
        ))}
      </ul>
      <AddButton
        className={styles.bulletAction}
        icon={<Plus size={14} />}
        onClick={addBullet}
      >
        Bullet
      </AddButton>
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
      {/* 👇 THIS MUST BE THE LAST CHILD FOR THE CSS TO WORK */}
      <RemoveButton
        ariaLabel="Remove bullet block"
        onClick={onRemove}
      />
    </div>
  );
}