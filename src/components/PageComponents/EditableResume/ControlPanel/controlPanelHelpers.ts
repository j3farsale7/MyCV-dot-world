import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export function isSectionFixed(section: ResumeSection) {
  return section.fixed === true;
}

export function canSectionHide(section: ResumeSection) {
  return !section.fixed && section.canHide !== false;
}

export function canSectionDrag(section: ResumeSection) {
  return !section.fixed && section.canDrag !== false;
}

export function canSectionRemove(section: ResumeSection) {
  return !section.fixed && section.canRemove === true;
}

export function splitSections(sections: ResumeSection[]) {
  return {
    fixedSections: sections.filter(isSectionFixed),
    movableSections: sections.filter((section) => !isSectionFixed(section)),
  };
}

export function moveArrayItem<T>(array: T[], fromIndex: number, toIndex: number) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= array.length ||
    toIndex >= array.length
  ) {
    return array;
  }

  const nextArray = [...array];
  const [movedItem] = nextArray.splice(fromIndex, 1);

  if (!movedItem) {
    return array;
  }

  nextArray.splice(toIndex, 0, movedItem);

  return nextArray;
}

export function rebuildSectionsWithMovableOrder(
  currentSections: ResumeSection[],
  nextMovableSections: ResumeSection[]
) {
  const { fixedSections } = splitSections(currentSections);

  return [...fixedSections, ...nextMovableSections];
}

export function setSectionVisibility(
  sections: ResumeSection[],
  sectionId: string,
  visible: boolean
) {
  return sections.map((section) => {
    if (section.id !== sectionId || !canSectionHide(section)) {
      return section;
    }

    return {
      ...section,
      visible,
    };
  });
}

export function removeSectionById(
  sections: ResumeSection[],
  sectionId: string
) {
  return sections.filter((section) => {
    if (section.id !== sectionId) {
      return true;
    }

    return !canSectionRemove(section);
  });
}

export function reorderSectionsByDrag(
  sections: ResumeSection[],
  activeId: string,
  overId: string
) {
  if (activeId === overId) {
    return sections;
  }

  const { movableSections } = splitSections(sections);

  const oldIndex = movableSections.findIndex(
    (section) => section.id === activeId
  );

  const newIndex = movableSections.findIndex(
    (section) => section.id === overId
  );

  if (oldIndex < 0 || newIndex < 0) {
    return sections;
  }

  const nextMovableSections = moveArrayItem(
    movableSections,
    oldIndex,
    newIndex
  );

  return rebuildSectionsWithMovableOrder(sections, nextMovableSections);
}