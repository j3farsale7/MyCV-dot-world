// src/components/PageComponents/EditableResume/ControlPanel/SectionControlRow.tsx
'use client';
import {
  forwardRef,
  type CSSProperties,
  type ReactNode,
} from 'react';
import Toggle from '@/components/CoreComponents/Toggle';
import RemoveButton from '@/components/SectionBuilder/PrimaryComponents/RemoveButton';
import { cx } from '@/components/CoreComponents/classNames';
import {
  canHideResumeSection,
  canRemoveResumeSection,
} from '@/components/ResumeData/sectionPermissions';
import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import styles from '../EditableResumeControlPanel.module.css';

type Props = {
  section: ResumeSection;
  isFixedRow?: boolean;
  isDragging?: boolean;
  dragHandle?: ReactNode;
  style?: CSSProperties;
  onToggleSection: (sectionId: string, visible: boolean) => void;
  onRemoveSection: (sectionId: string) => void;
};

const SectionControlRow = forwardRef<HTMLLIElement, Props>(
  function SectionControlRow(
    {
      section,
      isFixedRow = false,
      isDragging = false,
      dragHandle,
      style,
      onToggleSection,
      onRemoveSection,
    },
    ref
  ) {
    const isToggleable = canHideResumeSection(section);
    const isRemovable = canRemoveResumeSection(section);
    const displayLabel = section.title.trim() || 'Untitled section';

    return (
      <li
        ref={ref}
        style={style}
        className={cx(
          styles.sectionRow,
          isFixedRow && styles.fixedRow,
          isDragging && styles.dragging
        )}
      >
        <div className={styles.dragColumn}>
          {dragHandle ?? (
            <button
              type="button"
              disabled
              className={cx(styles.dragHandle, styles.dragHandleDisabled)}
              aria-label={`${displayLabel} is fixed`}
            >
              <span aria-hidden="true">::</span>
            </button>
          )}
        </div>
        <div className={styles.sectionInfo}>
          <div className={styles.sectionTitleLine}>
            <span className={styles.sectionName}>{displayLabel}</span>
            <span className={styles.badgeRow}>
              {section.fixed && (
                <span className={styles.fixedBadge}>Fixed</span>
              )}
              {!section.visible && (
                <span className={styles.hiddenBadge}>Hidden</span>
              )}
            </span>
          </div>
          {section.description && (
            <p className={styles.sectionDescription}>
              {section.description}
            </p>
          )}
        </div>
        <div className={styles.sectionControls}>
          <Toggle
            checked={section.visible}
            disabled={!isToggleable}
            ariaLabel={`${section.visible ? 'Hide' : 'Show'} ${displayLabel}`}
            onChange={(checked) => onToggleSection(section.id, checked)}
          />
          {isRemovable && (
            <RemoveButton
              ariaLabel={`Remove ${displayLabel}`}
              onClick={() => onRemoveSection(section.id)}
            />
          )}
        </div>
      </li>
    );
  }
);

export default SectionControlRow;