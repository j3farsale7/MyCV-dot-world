import Image from 'next/image';
import type { PhotoRow } from '@/components/ResumeData/resumeTypes';
import { isRowEmpty } from '@/components/ResumeData/resumeFormatters';
import styles from '../DisplayedSection.module.css';

type Props = {
  row: PhotoRow;
};

function getPhotoClassName(size: PhotoRow['size']) {
  switch (size) {
    case 'medium':
      return styles.photoMedium;
    case 'max':
      return styles.photoMax;
    case 'mini':
    default:
      return styles.photoMini;
  }
}

export default function PhotoRowView({ row }: Props) {
  if (isRowEmpty(row) || !row.src) {
    return null;
  }

  return (
    <Image
      src={row.src}
      alt="Profile"
      width={150}
      height={150}
      loading="lazy"
      unoptimized={false}
      className={`${styles.photo} ${getPhotoClassName(row.size)}`}
      style={{ background: 'white' }}   // ← force white background
      data-row-id={row.id}
      data-row-type={row.type}
    />
  );
}