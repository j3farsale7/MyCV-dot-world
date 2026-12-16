import type { DateRow } from '@/components/ResumeData/resumeTypes';
import {
  formatDateRow,
  isRowEmpty,
} from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: DateRow;
};

export default function DateRowView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  const dateText = formatDateRow(row);

  if (!dateText) {
    return null;
  }

  return (
    <div
      className={styles.metaLine}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {dateText}
    </div>
  );
}