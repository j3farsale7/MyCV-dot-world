'use client';

import { cx } from '@/components/CoreComponents/classNames';
import coreStyles from '@/components/CoreComponents/CoreComponents.module.css';
import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import DividerModeControl from './ControlPanel/DividerModeControl';
import SectionManager from './ControlPanel/SectionManager';
import type { DividerMode } from './ControlPanel/controlPanelTypes';
import styles from './EditableResumeControlPanel.module.css';

const SHOW_DIVIDER_CONTROLS = false;

type Props = {
  sections: ResumeSection[];
  dividerMode: DividerMode;
  onSectionsChange: (sections: ResumeSection[]) => void;
  onCreateCustomSection: () => void;
  onDividerModeChange: (mode: DividerMode) => void;
  onRequestClose: () => void;
  className?: string;
};

export default function EditableResumeControlPanel({
  sections,
  dividerMode,
  onSectionsChange,
  onCreateCustomSection,
  onDividerModeChange,
  className,
}: Props) {
  return (
    <div className={cx(coreStyles.coreTheme, styles.panel, className)}>
{/*       <header className={styles.header}>
        <div className={styles.headerText}>
          <h2 className={styles.title}>Resume controls</h2>
          <p className={styles.description}>
            Manage section visibility, order, added sections, and section lines.
          </p>
        </div>
      </header> */}

      <SectionManager
        sections={sections}
        onSectionsChange={onSectionsChange}
        onCreateCustomSection={onCreateCustomSection}
      />

      {SHOW_DIVIDER_CONTROLS && (
        <DividerModeControl
          value={dividerMode}
          onChange={onDividerModeChange}
        />
      )}
    </div>
  );
}