import type { ContactRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: ContactRow;
};

export default function ContactRowView({ row }: Props) {
  if (isRowEmpty(row)) {
    return null;
  }

  const location = [row.city, row.state, row.country]
    .filter((part) => typeof part === 'string' && part.trim())
    .join(', ');

  const contactParts = [
    location,
    row.phone ?? '',
    row.email ?? '',
    ...(row.links ?? [])
      .filter((link) => link && typeof link.url === 'string' && link.url.trim())
      .map((link) => link.url),
  ].filter((part) => typeof part === 'string' && part.trim());

  if (contactParts.length === 0) {
    return null;
  }

  return (
    <div
      className={styles.identityContactLine}
      data-row-id={row.id}
      data-row-type={row.type}
    >
      {contactParts.map((part, index) => (
        <span key={`${part}-${index}`}>
          {index > 0 && <span> | </span>}
          <span>{part}</span>
        </span>
      ))}
    </div>
  );
}