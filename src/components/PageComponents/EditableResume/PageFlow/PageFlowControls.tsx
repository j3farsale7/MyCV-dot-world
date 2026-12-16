'use client';

import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import type { PageFlowMode } from './pageFlowTypes';
import styles from './PageFlowControls.module.css';

type Props = {
  mode: PageFlowMode;
  onModeChange: (mode: PageFlowMode) => void;
};

/**
 * Safely determines if the component is rendering on the client.
 * Uses useSyncExternalStore to avoid the "setState in effect" cascading render penalty.
 */
function useIsClient() {
  return useSyncExternalStore(
    () => () => {}, // Empty subscribe function (client environment doesn't change)
    () => true,     // Client snapshot
    () => false     // Server snapshot
  );
}

export default function PageFlowControls({
  mode,
  onModeChange,
}: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const isMounted = useIsClient();
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isModalOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setIsModalOpen(false);
    }
    
    function handlePointerDown(e: PointerEvent) {
      if (modalRef.current && !modalRef.current.contains(e.target as Node)) {
        setIsModalOpen(false);
      }
    }

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isModalOpen]);

  const modalContent = isModalOpen ? (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="overflow-modal-title">
      <div className={styles.modal} ref={modalRef}>
        <div className={styles.modalHeader}>
          <h2 id="overflow-modal-title" className={styles.modalTitle}>
            Handling Page Overflow
          </h2>
          <button
            type="button"
            className={styles.closeButton}
            onClick={() => setIsModalOpen(false)}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>
        
        <div className={styles.modalBody}>
          <p>
            When your resume content exceeds the height of a single page, the overflow mechanism determines how the extra content is moved to the next page.
          </p>
          
          <div className={styles.optionCard}>
            <h4 className={styles.optionCardTitle}>Move sections</h4>
            <p className={styles.optionCardText}>
              Keeps entire sections together. If a section doesn&apos;t fit on the current page, the whole section moves to the next page. This prevents sections from being awkwardly split, but may leave larger blank spaces at the bottom of pages.
            </p>
          </div>

          <div className={styles.optionCard}>
            <h4 className={styles.optionCardTitle}>Move blocks</h4>
            <p className={styles.optionCardText}>
              Splits large sections by moving individual blocks (like specific jobs or projects) to the next page. This creates a more compact layout and reduces blank spaces, but a single section might span across two pages.
            </p>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      <section className={styles.container} aria-label="Page overflow controls">
        <div className={styles.header}>
          <div className={styles.headerText}>
            <h3 className={styles.title}>Overflow</h3>
            <p className={styles.subtitle}>How do you want to handle overflow?</p>
          </div>
          <button
            type="button"
            className={styles.infoButton}
            onClick={() => setIsModalOpen(true)}
            aria-label="Learn more about overflow handling"
            title="Learn more about overflow handling"
          >
            ?
          </button>
        </div>
        
        <div className={styles.pillsContainer} role="radiogroup" aria-label="Overflow handling mode">
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'section'}
            className={`${styles.pill} ${mode === 'section' ? styles.pillActive : ''}`}
            onClick={() => onModeChange('section')}
          >
            Move sections
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={mode === 'block'}
            className={`${styles.pill} ${mode === 'block' ? styles.pillActive : ''}`}
            onClick={() => onModeChange('block')}
          >
            Move blocks
          </button>
        </div>
      </section>

      {/* Render the modal directly into the document body only on the client */}
      {isMounted && modalContent && createPortal(modalContent, document.body)}
    </>
  );
}