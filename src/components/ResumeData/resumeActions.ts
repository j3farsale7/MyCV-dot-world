import type {
  ResumeBlock,
  ResumeRow,
  ResumeSection,
} from './resumeTypes';

import { getBlockSortValue } from './resumeFormatters';

export function updateSectionById(
  sections: ResumeSection[],
  sectionId: string,
  updater: (section: ResumeSection) => ResumeSection
) {
  return sections.map((section) =>
    section.id === sectionId ? updater(section) : section
  );
}

export function updateBlockById(
  blocks: ResumeBlock[],
  blockId: string,
  updater: (block: ResumeBlock) => ResumeBlock
) {
  return blocks.map((block) =>
    block.id === blockId ? updater(block) : block
  );
}

export function updateRowById(
  rows: ResumeRow[],
  rowId: string,
  updater: (row: ResumeRow) => ResumeRow
) {
  return rows.map((row) =>
    row.id === rowId ? updater(row) : row
  );
}

export function removeSectionById(sections: ResumeSection[], sectionId: string) {
  return sections.filter((section) => section.id !== sectionId || section.fixed);
}

export function removeBlockById(blocks: ResumeBlock[], blockId: string) {
  return blocks.filter((block) => block.id !== blockId);
}

export function removeRowById(rows: ResumeRow[], rowId: string) {
  return rows.filter((row) => row.id !== rowId);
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

export function setSectionVisibility(
  sections: ResumeSection[],
  sectionId: string,
  visible: boolean
) {
  return updateSectionById(sections, sectionId, (section) => {
    if (section.fixed || section.canHide === false) {
      return section;
    }

    return {
      ...section,
      visible,
    };
  });
}

export function sortBlocksByDateDesc(blocks: ResumeBlock[]) {
  return [...blocks].sort(
    (a, b) => getBlockSortValue(b) - getBlockSortValue(a)
  );
}

export function areBlocksSortedByDateDesc(blocks: ResumeBlock[]) {
  return blocks.every((block, index, array) => {
    if (index === 0) {
      return true;
    }

    return getBlockSortValue(array[index - 1]) >= getBlockSortValue(block);
  });
}