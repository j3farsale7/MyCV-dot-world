import type { MouseEvent } from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import coreStyles from '@/components/CoreComponents/CoreComponents.module.css';
import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import DisplayedBlock from './DisplayedBlock';
import styles from './DisplayedSection.module.css';

type Props = {
  section: ResumeSection;
  clickable?: boolean;
  hideDivider?: boolean;
  onClick?: (event: MouseEvent<HTMLElement>) => void;
};

export default function DisplayedSection({
  section,
  clickable = false,
  hideDivider = false,
  onClick,
}: Props) {
  if (!section.visible) {
    return null;
  }

  return (
    <>
      <section
        className={cx(
          coreStyles.coreTheme,
          styles.displayedSection,
          clickable && coreStyles.clickable,
          clickable && coreStyles.hoverSurface
        )}
        data-section-id={section.id}
        data-section-type={section.type}
        onClick={onClick}
      >
        {section.type !== 'identity' && (
          <header className={styles.sectionHeader}>
            <h2 className={styles.sectionTitle}>
              {section.title}
            </h2>
          </header>
        )}

        <div className={styles.blockList}>
          {section.blocks.map((block) => (
            <DisplayedBlock
              key={block.id}
              block={block}
              sectionType={section.type}
            />
          ))}
        </div>
      </section>

      {!hideDivider && <hr className={styles.divider} />}
    </>
  );
}