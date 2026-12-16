import type { LocationRow } from '@/components/ResumeData/resumeTypes';
import {
  formatLocationRow,
  isRowEmpty,
} from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: LocationRow;
};

export default function LocationRowView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  const locationText = formatLocationRow(row);

  if (!locationText) {
    return null;
  }

  return (
    <div
      className={styles.metaLine}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {locationText}
    </div>
  );
}