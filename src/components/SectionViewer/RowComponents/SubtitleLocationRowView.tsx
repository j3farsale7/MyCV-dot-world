import type { SubtitleLocationRow } from '@/components/ResumeData/resumeTypes';
import styles from '../DisplayedSection.module.css';

type Props = { row: SubtitleLocationRow };

export default function SubtitleLocationRowView({ row }: Props) {
  const subtitle = row.subtitle?.trim();
  const location = row.location?.trim();
  if (!subtitle && !location) return null;

  return (
    <div className={styles.subtitleLocationRow}>
      {subtitle && <span className={styles.titleSecondary}>{subtitle}</span>}
      {location && <span className={styles.titleLocation}>{location}</span>}
    </div>
  );
}