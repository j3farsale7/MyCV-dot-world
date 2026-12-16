import type { TextRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: TextRow;
};

export default function TextRowView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  return (
    <p
      className={styles.textBlock}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {row.text}
    </p>
  );
}