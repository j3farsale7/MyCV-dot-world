// src/components/PageComponents/ResumeCanvas/ResumeCanvas.tsx
'use client';
import { useEffect, useState } from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import type { DividerMode } from '@/components/ResumeData/resumeLayoutTypes';
import { createSectionSlots } from '@/components/ResumeData/sectionSlotHelpers';
import DisplayedSection from '@/components/SectionViewer/DisplayedSection';
import coreStyles from '@/components/CoreComponents/CoreComponents.module.css';
import styles from './ResumeCanvas.module.css';
import { useSyncExternalStore } from 'react';



type Props = {
  sections: ResumeSection[];
  dividerMode?: DividerMode;
  className?: string;
  paperClassName?: string;
};

const A4_WIDTH_PX = 794;

function subscribeToResize(callback: () => void) {
  window.addEventListener('resize', callback);
  return () => window.removeEventListener('resize', callback);
}

function getViewportWidth() {
  return window.innerWidth;
}

function getServerViewportWidth() {
  return A4_WIDTH_PX; // Matches the server/default state to prevent hydration errors
}

export default function ResumeCanvas({
  sections,
  dividerMode = 'all',
  className,
  paperClassName,
}: Props) {
  const sectionSlots = createSectionSlots(sections, dividerMode);
  // 1. Default to desktop width on the server AND the initial client render
  const viewportWidth = useSyncExternalStore(
    subscribeToResize,
    getViewportWidth,
    getServerViewportWidth
  );

  /* const isMobile = viewportWidth < 768; */
  // Only scale on truly small mobile screens (not tablets or small laptops)
  const isMobile = viewportWidth < 480;
  const mobilePadding = 16;
  const availableMobileWidth = viewportWidth - mobilePadding;
  const scale = isMobile ? Math.min(1, availableMobileWidth / A4_WIDTH_PX) : 1;

  return (
    <main
      className={cx(coreStyles.coreTheme, styles.canvas, className)}
      data-mobile={isMobile ? 'true' : 'false'}
      style={
        isMobile
          ? ({
              '--mobile-scale': scale,
              '--mobile-page-width': `${A4_WIDTH_PX}px`,
            } as React.CSSProperties)
          : undefined
      }
    >
      <div
        className={cx(styles.paper, paperClassName)}
        style={
          isMobile
            ? {
                transform: `scale(${scale})`,
                transformOrigin: 'top center',
                width: `${A4_WIDTH_PX}px`,
                marginBottom: `-${(1 - scale) * 1123}px`,
              }
            : undefined
        }
      >
        {sectionSlots.map(({ section, hideDivider }) => (
          <div
            key={section.id}
            className={styles.sectionSlot}
            data-section-id={section.id}
            data-section-type={section.type}
            data-section-visible={section.visible ? 'true' : 'false'}
          >
            <DisplayedSection
              section={section}
              hideDivider={hideDivider}
            />
          </div>
        ))}
      </div>
    </main>
  );
}