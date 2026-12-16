import type { ResumeBlock, ResumeSection } from '@/components/ResumeData/resumeTypes';
import type {
  PageFlowItem,
  PageFlowMode,
  PageFlowPage,
  PageFlowSectionSlot,
} from './pageFlowTypes';

function createPageId(index: number) {
  return `page-${index + 1}`;
}

function createSectionItem(slot: PageFlowSectionSlot): PageFlowItem {
  return {
    id: `section:${slot.section.id}`,
    kind: 'section',
    originalSectionId: slot.section.id,
    section: slot.section,
    hideDivider: slot.hideDivider,
  };
}

function createSectionFragment({
  section,
  block,
  blockIndex,
/*   blockCount, */
}: {
  section: ResumeSection;
  block: ResumeBlock;
  blockIndex: number;
/*   blockCount: number; */
}): ResumeSection {
  const isFirstFragment = blockIndex === 0;

  return {
    ...section,
    id: `${section.id}__block-fragment-${block.id}`,
    title: isFirstFragment ? section.title : '',
    description: isFirstFragment ? section.description : undefined,
    fixed: true,
    canDrag: false,
    canRemove: false,
    blocks: [block],
  };
}

function createBlockItems(slot: PageFlowSectionSlot): PageFlowItem[] {
  const { section } = slot;

  if (section.blocks.length <= 1) {
    return [createSectionItem(slot)];
  }

  return section.blocks.map((block, blockIndex) => {
    const isLastBlock = blockIndex === section.blocks.length - 1;

    return {
      id: `block:${section.id}:${block.id}`,
      kind: 'blockFragment',
      originalSectionId: section.id,
      section: createSectionFragment({
        section,
        block,
        blockIndex,
/*         blockCount: section.blocks.length, */
      }),
      hideDivider: slot.hideDivider || !isLastBlock,
    } satisfies PageFlowItem;
  });
}

export function createPageFlowItems({
  sectionSlots,
  mode,
}: {
  sectionSlots: PageFlowSectionSlot[];
  mode: PageFlowMode;
}) {
  return sectionSlots.flatMap((slot) => {
    if (mode === 'block') {
      return createBlockItems(slot);
    }

    return [createSectionItem(slot)];
  });
}

export function createFallbackPages(items: PageFlowItem[]): PageFlowPage[] {
  return [
    {
      id: createPageId(0),
      items,
    },
  ];
}

export function paginateItemsByHeight({
  items,
  itemHeights,
  pageContentHeight,
}: {
  items: PageFlowItem[];
  itemHeights: Map<string, number>;
  pageContentHeight: number;
}): PageFlowPage[] {
  if (items.length === 0) {
    return createFallbackPages(items);
  }

  if (pageContentHeight <= 0) {
    return createFallbackPages(items);
  }

  const pages: PageFlowPage[] = [];
  let currentItems: PageFlowItem[] = [];
  let currentHeight = 0;

  function pushCurrentPage() {
    pages.push({
      id: createPageId(pages.length),
      items: currentItems,
    });

    currentItems = [];
    currentHeight = 0;
  }

  for (const item of items) {
    const itemHeight = Math.ceil(itemHeights.get(item.id) ?? 0);
    const shouldStartNewPage =
      currentItems.length > 0 && currentHeight + itemHeight > pageContentHeight;

    if (shouldStartNewPage) {
      pushCurrentPage();
    }

    currentItems.push(item);
    currentHeight += itemHeight;
  }

  if (currentItems.length > 0 || pages.length === 0) {
    pushCurrentPage();
  }

  return pages;
}

export function arePageLayoutsEqual(
  firstPages: PageFlowPage[],
  secondPages: PageFlowPage[]
) {
  if (firstPages.length !== secondPages.length) {
    return false;
  }

  return firstPages.every((firstPage, pageIndex) => {
    const secondPage = secondPages[pageIndex];

    if (!secondPage || firstPage.items.length !== secondPage.items.length) {
      return false;
    }

    return firstPage.items.every((item, itemIndex) => {
      return item.id === secondPage.items[itemIndex]?.id;
    });
  });
}

export function pagesMatchItems({
  pages,
  items,
}: {
  pages: PageFlowPage[];
  items: PageFlowItem[];
}) {
  const pageItemIds = pages.flatMap((page) => page.items.map((item) => item.id));
  const itemIds = items.map((item) => item.id);

  if (pageItemIds.length !== itemIds.length) {
    return false;
  }

  return pageItemIds.every((itemId, index) => itemId === itemIds[index]);
}
