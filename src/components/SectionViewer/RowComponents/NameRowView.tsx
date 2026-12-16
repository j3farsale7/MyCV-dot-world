import type { NameRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: NameRow;
};

export default function NameRowView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  const nameParts = [
    row.prefix ?? '',
    row.firstName ?? '',
    row.showMiddleName ? (row.middleName ?? '') : '',
    row.lastName ?? '',
  ].filter((part) => typeof part === 'string' && part.trim());

  if (nameParts.length === 0) {
    return null;
  }

  return (
    <h1
      className={styles.identityName}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {nameParts.join(' ')}
    </h1>
  );
}