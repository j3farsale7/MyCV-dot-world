import type { TagsRow } from '@/components/ResumeData/resumeTypes';
import styles from '../DisplayedSection.module.css';

type Props = { row: TagsRow };

export default function TagsRowView({ row }: Props) {
  const rawTags = row.tags ?? [];
  const uniqueTags = Array.from(new Set(rawTags.map(t => t.trim()).filter(Boolean)));

  if (uniqueTags.length === 0) return null;

  return (
    <div className={styles.tagsContainer} data-row-id={row.id} data-row-type={row.type}>
      {uniqueTags.map(tag => (
        <span key={tag} className={styles.tag}>{tag}</span>
      ))}
    </div>
  );
}