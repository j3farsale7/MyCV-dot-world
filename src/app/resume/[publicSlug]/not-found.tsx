import Link from 'next/link';
import styles from './ResumePage.module.css';

export default function PublicResumeNotFound() {
  return (
    <main className={styles.notFoundPage}>
      <section className={styles.notFoundCard}>
        <p className={styles.eyebrow}>Resume not found</p>

        <h1 className={styles.notFoundTitle}>
          This resume is not available
        </h1>

        <p className={styles.notFoundText}>
          The public link may be incorrect, unpublished, or no longer active.
        </p>

        <div className={styles.notFoundActions}>
          <Link
            href="/"
            className={styles.primaryLink}
          >
            Go to Resume Builder
          </Link>

          <Link
            href="/templates"
            className={styles.secondaryLink}
          >
            Browse templates
          </Link>
        </div>
      </section>
    </main>
  );
}