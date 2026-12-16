import type { InfoRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: InfoRow;
};

export default function InfoRowView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  const label = row.label ?? '';
  const value = row.value ?? '';
  const hasLabel = label.trim() !== '';
  const hasValue = value.trim() !== '';

  return (
    <div
      className={styles.infoLine}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {hasLabel && (
        <strong className={styles.infoLabel}>
          {label}:
        </strong>
      )}
      {hasLabel && hasValue && <span> </span>}
      {hasValue && <span>{value}</span>}
    </div>
  );
}