import type { BulletListRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: BulletListRow;
};

export default function BulletListView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  const bullets = row.bullets ?? [];
  const visibleBullets = bullets.filter((bullet) => bullet && typeof bullet.text === 'string' && bullet.text.trim());

  if (visibleBullets.length === 0) {
    return null;
  }

  return (
    <ul
      className={styles.bulletList}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {visibleBullets.map((bullet) => (
        <li key={bullet.id}>
          {bullet.text}
        </li>
      ))}
    </ul>
  );
}