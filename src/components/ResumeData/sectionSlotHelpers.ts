import type { ResumeSection } from './resumeTypes';
import type { DividerMode } from './resumeLayoutTypes';

export type SectionSlot = {
  section: ResumeSection;
  hideDivider: boolean;
};

export function orderSectionsForRender(sections: ResumeSection[]) {
  const fixedSections = sections.filter((section) => section.fixed);
  const movableSections = sections.filter((section) => !section.fixed);

  return [...fixedSections, ...movableSections];
}

export function shouldHideSectionDivider(
  dividerMode: DividerMode,
  visibleSectionIndex: number
) {
  if (dividerMode === 'none') {
    return true;
  }

  if (dividerMode === 'firstOnly') {
    return visibleSectionIndex !== 0;
  }

  return false;
}

export function createSectionSlots(
  sections: ResumeSection[],
  dividerMode: DividerMode
): SectionSlot[] {
  const orderedSections = orderSectionsForRender(sections);

  const visibleIndexBySectionId = new Map(
    orderedSections
      .filter((section) => section.visible)
      .map((section, index) => [section.id, index])
  );

  return orderedSections.map((section) => {
    const visibleSectionIndex = visibleIndexBySectionId.get(section.id);

    const hideDivider =
      !section.visible ||
      visibleSectionIndex === undefined ||
      shouldHideSectionDivider(dividerMode, visibleSectionIndex);

    return {
      section,
      hideDivider,
    };
  });
}