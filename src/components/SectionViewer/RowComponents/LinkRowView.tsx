import type { LinkRow } from '@/components/ResumeData/resumeTypes';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: LinkRow;
};

export default function LinkRowView({ row }: Props) {
  const url = (row.url ?? '').trim();
  if (!url) {
    return null;
  }

  const label = (row.label ?? '').trim() || url;

  return (
    <p
      className={styles.linkLine}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      <a
        className={styles.link}
        href={url}
        target="_blank"
        rel="noreferrer"
      >
        {label}
      </a>
    </p>
  );
}