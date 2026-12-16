import type { TitleRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: TitleRow;
  secondaryStrong?: boolean;
};

export default function TitleRowView({
  row,
  secondaryStrong = false,
}: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  const primary = row.primary ?? '';
  const secondary = row.secondary ?? '';
  const hasPrimary = primary.trim() !== '';
  const hasSecondary = secondary.trim() !== '';

  return (
    <h3
      className={styles.titleLine}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {hasPrimary && (
        <span className={styles.titlePrimary}>
          {primary}
        </span>
      )}
      {hasPrimary && hasSecondary && <span> — </span>}
      {hasSecondary && (
        <span
          className={
            secondaryStrong
              ? styles.titleSecondaryStrong
              : styles.titleSecondary
          }
        >
          {secondary}
        </span>
      )}
    </h3>
  );
}