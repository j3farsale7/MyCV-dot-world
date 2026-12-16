import type {
  ResumeBlock,
  ResumeRow,
  ResumeRowType,
  ResumeSection,
} from '@/components/ResumeData/resumeTypes';
import { createCustomBlock } from './createCustomBlock';
import { createCustomRow } from './createCustomRow';

function moveArrayItem<T>(items: T[], fromIndex: number, toIndex: number) {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= items.length ||
    toIndex >= items.length ||
    fromIndex === toIndex
  ) {
    return items;
  }

  const nextItems = [...items];
  const [movedItem] = nextItems.splice(fromIndex, 1);

  if (!movedItem) {
    return items;
  }

  nextItems.splice(toIndex, 0, movedItem);

  return nextItems;
}

export function addBlockToSection(section: ResumeSection): ResumeSection {
  return {
    ...section,
    blocks: [...section.blocks, createCustomBlock()],
  };
}

export function removeBlockFromSection({
  section,
  blockId,
}: {
  section: ResumeSection;
  blockId: string;
}): ResumeSection {
  if (section.blocks.length <= 1) {
    return section;
  }

  return {
    ...section,
    blocks: section.blocks.filter((block) => block.id !== blockId),
  };
}

export function moveBlockInSection({
  section,
  blockId,
  direction,
}: {
  section: ResumeSection;
  blockId: string;
  direction: 'up' | 'down';
}): ResumeSection {
  const fromIndex = section.blocks.findIndex((block) => block.id === blockId);

  if (fromIndex === -1) {
    return section;
  }

  const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;

  return {
    ...section,
    blocks: moveArrayItem(section.blocks, fromIndex, toIndex),
  };
}

export function addRowToBlock({
  section,
  blockId,
  rowType,
}: {
  section: ResumeSection;
  blockId: string;
  rowType: ResumeRowType;
}): ResumeSection {
  return {
    ...section,
    blocks: section.blocks.map((block) => {
      if (block.id !== blockId) {
        return block;
      }

      return {
        ...block,
        rows: [...block.rows, createCustomRow(rowType)],
      };
    }),
  };
}

export function removeRowFromBlock({
  section,
  blockId,
  rowId,
}: {
  section: ResumeSection;
  blockId: string;
  rowId: string;
}): ResumeSection {
  return {
    ...section,
    blocks: section.blocks.map((block) => {
      if (block.id !== blockId) {
        return block;
      }

      if (block.rows.length <= 1) {
        return block;
      }

      return {
        ...block,
        rows: block.rows.filter((row) => row.id !== rowId),
      };
    }),
  };
}

export function updateRowInBlock({
  section,
  blockId,
  row,
}: {
  section: ResumeSection;
  blockId: string;
  row: ResumeRow;
}): ResumeSection {
  return {
    ...section,
    blocks: section.blocks.map((block) => {
      if (block.id !== blockId) {
        return block;
      }

      return {
        ...block,
        rows: block.rows.map((currentRow) =>
          currentRow.id === row.id ? row : currentRow
        ),
      };
    }),
  };
}

export function setRowVisibilityInBlock({
  section,
  blockId,
  rowId,
  visible,
}: {
  section: ResumeSection;
  blockId: string;
  rowId: string;
  visible: boolean;
}): ResumeSection {
  return {
    ...section,
    blocks: section.blocks.map((block) => {
      if (block.id !== blockId) {
        return block;
      }

      return {
        ...block,
        rows: block.rows.map((row) =>
          row.id === rowId
            ? {
                ...row,
                visible,
              }
            : row
        ),
      };
    }),
  };
}

export function moveRowInBlock({
  section,
  blockId,
  rowId,
  direction,
}: {
  section: ResumeSection;
  blockId: string;
  rowId: string;
  direction: 'up' | 'down';
}): ResumeSection {
  return {
    ...section,
    blocks: section.blocks.map((block) => {
      if (block.id !== blockId) {
        return block;
      }

      const fromIndex = block.rows.findIndex((row) => row.id === rowId);

      if (fromIndex === -1) {
        return block;
      }

      const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;

      return {
        ...block,
        rows: moveArrayItem(block.rows, fromIndex, toIndex),
      };
    }),
  };
}

export function replaceBlockRows({
  block,
  rows,
}: {
  block: ResumeBlock;
  rows: ResumeRow[];
}): ResumeBlock {
  return {
    ...block,
    rows,
  };
}
