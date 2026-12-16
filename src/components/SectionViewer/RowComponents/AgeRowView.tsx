import type { AgeRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: AgeRow;
};

export default function AgeRowView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  return (
    <p
      className={styles.identityAgeLine}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {row.age} years old
    </p>
  );
}