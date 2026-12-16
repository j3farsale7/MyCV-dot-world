'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import EditableSection from '@/components/EditableSection/EditableSection';
import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import styles from './SectionEditModal.module.css';

type Props = {
  section: ResumeSection | null;
  onSave: (section: ResumeSection) => void;
  onClose: () => void;
  onRequestRemove: (sectionId: string) => void;
};

type ModalContentProps = {
  section: ResumeSection;
  onSave: (section: ResumeSection) => void;
  onClose: () => void;
  onRequestRemove: (sectionId: string) => void;
};

export default function SectionEditModal({
  section,
  onSave,
  onClose,
  onRequestRemove,
}: Props) {
  if (!section) {
    return null;
  }

  return (
    <SectionEditModalContent
      key={section.id}
      section={section}
      onSave={onSave}
      onClose={onClose}
      onRequestRemove={onRequestRemove}
    />
  );
}

function SectionEditModalContent({
  section,
  onSave,
  onClose,
  onRequestRemove,
}: ModalContentProps) {
  const [draftSection, setDraftSection] = useState<ResumeSection>(section);
  const modalRef = useRef<HTMLElement | null>(null);
  const latestDraftSectionRef = useRef<ResumeSection>(section);
  const isClosingRef = useRef(false);

  function updateDraftSection(nextSection: ResumeSection) {
    latestDraftSectionRef.current = nextSection;
    setDraftSection(nextSection);
  }

  const saveAndClose = useCallback(() => {
    if (isClosingRef.current) {
      return;
    }
    isClosingRef.current = true;
    /* 
      Important: 
      Delay saving by one tick so input blur/change handlers inside the modal 
      can finish updating the draft before the modal saves.
    */
    window.setTimeout(() => {
      onSave(latestDraftSectionRef.current);
      onClose();
    }, 0);
  }, [onSave, onClose]);

  // Keep a ref to saveAndClose so the useEffect doesn't need it in the dependency array
  const saveAndCloseRef = useRef(saveAndClose);
  useEffect(() => {
    saveAndCloseRef.current = saveAndClose;
  }, [saveAndClose]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        saveAndCloseRef.current();
      } else if (event.key === 'Enter') {
        // Allow Enter to insert newlines in textareas
        if (event.target instanceof HTMLTextAreaElement) {
          return;
        }
        saveAndCloseRef.current();
      }
    }

    function handlePointerDown(event: PointerEvent) {
      const modalElement = modalRef.current;
      if (!modalElement) {
        return;
      }
      if (!(event.target instanceof Node)) {
        return;
      }
      if (modalElement.contains(event.target)) {
        return;
      }
      // Clicked outside the modal
      saveAndCloseRef.current();
    }

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []); // Empty dependency array ensures this only runs on mount and unmount

  return (
    <div
      className={styles.backdrop}
      role="presentation"
    >
      <section
        ref={modalRef}
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="section-edit-modal-title"
      >
        <header className={styles.header}>
          <div>
            <p className={styles.eyebrow}>
              Edit section
            </p>
{/*             <h2
              id="section-edit-modal-title"
              className={styles.title}
            >
              {draftSection.title || 'Untitled section'}
            </h2> */}
          </div>
          <button
            type="button"
            className={styles.closeButton}
            aria-label="Save and close editor"
            onClick={saveAndClose}
          >
            ×
          </button>
        </header>
        <div className={styles.body}>
          <EditableSection
            section={draftSection}
            mode="edit"
            hideDivider
            canEditTitle={!draftSection.fixed}
            onChange={updateDraftSection}
            onEnterEditMode={() => undefined}
            onExitEditMode={saveAndClose}
            onRequestRemove={(sectionId) => {
              onRequestRemove(sectionId);
              onClose();
            }}
          />
        </div>
      </section>
    </div>
  );
}