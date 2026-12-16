// src/components/RouteProgressBar/RouteProgressBar.tsx
'use client';

import { useProgress } from '@/contexts/ProgressContext';
import styles from './RouteProgressBar.module.css';

export default function RouteProgressBar() {
  const { isProgressing, progressPercent } = useProgress();

  if (!isProgressing && progressPercent === 0) return null;

  return (
    <div
      className={`${styles.bar} ${isProgressing ? styles.visible : styles.fadeOut}`}
      style={{ width: `${progressPercent}%` }}
      role="progressbar"
      aria-valuenow={Math.round(progressPercent)}
      aria-valuemin={0}
      aria-valuemax={100}
    />
  );
}