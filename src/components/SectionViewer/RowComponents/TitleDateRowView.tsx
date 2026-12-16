import type { TitleDateRow } from '@/components/ResumeData/resumeTypes';
import { formatMonthYear } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = { row: TitleDateRow };

export default function TitleDateRowView({ row }: Props) {
  const title = row.title?.trim();
  if (!title && !row.dateFrom && !row.present) return null;

  const dateParts = [
    row.dateFrom ? formatMonthYear(row.dateFrom) : '',
    row.present ? (row.presentLabel || 'Present') : row.dateUntil ? formatMonthYear(row.dateUntil) : '',
  ].filter(Boolean);
  const dateText = dateParts.join(' – ');

  return (
    <div className={styles.titleDateRow}>
      <span className={styles.titlePrimary}>{title}</span>
      {dateText && <span className={styles.titleDate}>{dateText}</span>}
    </div>
  );
}