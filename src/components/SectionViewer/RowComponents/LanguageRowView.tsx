import type { LanguageRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: LanguageRow;
};

export default function LanguageRowView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  return (
    <div
      className={styles.languageLine}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      <strong className={styles.infoLabel}>Language:</strong>{' '}
      {row.name}
      {row.level && <span> ({row.level})</span>}
    </div>
  );
}