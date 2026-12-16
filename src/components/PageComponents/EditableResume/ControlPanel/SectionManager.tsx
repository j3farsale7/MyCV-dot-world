'use client';

import Button from '@/components/CoreComponents/Button';
import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import SectionControlRow from './SectionControlRow';
import SortableSectionList from './SortableSectionList';
import {
  removeSectionById,
  reorderSectionsByDrag,
  setSectionVisibility,
  splitSections,
} from './controlPanelHelpers';
import styles from '../EditableResumeControlPanel.module.css';

type Props = {
  sections: ResumeSection[];
  onSectionsChange: (sections: ResumeSection[]) => void;
  onCreateCustomSection: () => void;
};

export default function SectionManager({
  sections,
  onSectionsChange,
  onCreateCustomSection,
}: Props) {
  const { fixedSections, movableSections } = splitSections(sections);

  function handleToggleSection(sectionId: string, visible: boolean) {
    onSectionsChange(setSectionVisibility(sections, sectionId, visible));
  }

  function handleRemoveSection(sectionId: string) {
    onSectionsChange(removeSectionById(sections, sectionId));
  }

  function handleReorderSections(activeId: string, overId: string) {
    onSectionsChange(reorderSectionsByDrag(sections, activeId, overId));
  }

  return (
    <section className={styles.group}>
      <header className={styles.groupHeaderWithAction}>
        <div className={styles.groupHeaderText}>
          <h3 className={styles.groupTitle}>Sections</h3>
        </div>

        <Button
          type="button"
          className={styles.addButton}
          onClick={onCreateCustomSection}
        >
          Create New Section
        </Button>
      </header>

      <ul className={styles.sectionList}>
        {fixedSections.map((section) => (
          <SectionControlRow
            key={section.id}
            section={section}
            isFixedRow
            onToggleSection={handleToggleSection}
            onRemoveSection={handleRemoveSection}
          />
        ))}

        <SortableSectionList
          sections={movableSections}
          onToggleSection={handleToggleSection}
          onRemoveSection={handleRemoveSection}
          onReorderSections={handleReorderSections}
        />
      </ul>
    </section>
  );
}