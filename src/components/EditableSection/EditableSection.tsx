'use client';

import {
  useRef,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { useClickOutside } from '@/hooks/useClickOutside';
import { cx } from '@/components/CoreComponents/classNames';
import type {
  ResumeSection,
  ResumeSectionMode,
} from '@/components/ResumeData/resumeTypes';
import DisplayedSection from '@/components/SectionViewer/DisplayedSection';
import FormSection from '@/components/SectionBuilder/FormSection';
import type { RowTypeOption } from '@/components/SectionBuilder/BlockComponents/FormBlockToolbar';
import styles from './EditableSection.module.css';

type Props = {
  section: ResumeSection;
  mode: ResumeSectionMode;
  hideDivider?: boolean;
  dragHandle?: ReactNode;
  rowOptions?: RowTypeOption[];
  canEditTitle?: boolean;
  className?: string;
  onChange: (section: ResumeSection) => void;
  onEnterEditMode: (sectionId: string) => void;
  onExitEditMode: () => void;
  onRequestRemove?: (sectionId: string) => void;
};

function shouldIgnoreViewClick(event: MouseEvent<HTMLElement>) {
  const target = event.target;

  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return Boolean(
    target.closest(
      [
        'a',
        'button',
        'input',
        'textarea',
        'select',
        'label',
        '[data-ignore-edit-click="true"]',
      ].join(', ')
    )
  );
}

export default function EditableSection({
  section,
  mode,
  hideDivider = false,
  dragHandle,
  rowOptions,
  canEditTitle = true,
  className,
  onChange,
  onEnterEditMode,
  onExitEditMode,
  onRequestRemove,
}: Props) {
  const sectionRef = useRef<HTMLDivElement | null>(null);

  useClickOutside(sectionRef, mode === 'edit', () => {
    onExitEditMode();
  });

  function enterEditMode(event: MouseEvent<HTMLElement>) {
    if (shouldIgnoreViewClick(event)) {
      return;
    }

    onEnterEditMode(section.id);
  }

  function handleDone() {
    onExitEditMode();
  }

  function handleHideSection() {
    onChange({
      ...section,
      visible: false,
    });

    onExitEditMode();
  }

  function handleRemoveSection() {
    onRequestRemove?.(section.id);
    onExitEditMode();
  }

  if (!section.visible) {
    return null;
  }

  return (
    <div
      ref={sectionRef}
      className={cx(styles.editableSection, className)}
      data-section-id={section.id}
      data-section-type={section.type}
      data-mode={mode}
    >
      {mode === 'view' ? (
        <DisplayedSection
          section={section}
          clickable
          hideDivider={hideDivider}
          onClick={enterEditMode}
        />
      ) : (
        <FormSection
          section={section}
          hideDivider={hideDivider}
          dragHandle={dragHandle}
          rowOptions={rowOptions}
          canEditTitle={canEditTitle}
          onChange={onChange}
          onDone={handleDone}
          onRequestHide={handleHideSection}
          onRequestRemove={
            onRequestRemove ? handleRemoveSection : undefined
          }
        />
      )}
    </div>
  );
}