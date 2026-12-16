'use client';

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import EditableSection from '@/components/EditableSection/EditableSection';
import type {
  ResumeBlock,
  ResumeSection,
} from '@/components/ResumeData/resumeTypes';
import type { PageFlowMode } from './pageFlowTypes';
import styles from './ResumePagedView.module.css';
import { useSyncExternalStore } from 'react';


const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

type SectionSlot = {
  section: ResumeSection;
  hideDivider: boolean;
};

type RenderedPageSlot = {
  renderKey: string;
  originalSectionId: string;
  section: ResumeSection;
  hideDivider: boolean;
  isContinuation: boolean;
};

type Props = {
  sectionSlots: SectionSlot[];
  mode: PageFlowMode;
  onOpenSection: (sectionId: string) => void;
  onRequestRemove: (sectionId: string) => void;
};

const PAGE_BOTTOM_SAFETY_PX = 18;
const SLOT_HEIGHT_SAFETY_PX = 4;
const FALLBACK_A4_CONTENT_HEIGHT_PX = 920;

// Defined outside the component so their references never change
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

function isInteractiveTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return Boolean(
    target.closest(
      'a, button, input, textarea, select, option, label, [role="button"], [data-no-section-edit="true"]'
    )
  );
}

function createPage() {
  return [] as RenderedPageSlot[];
}

function createSectionRenderSlot(slot: SectionSlot): RenderedPageSlot {
  return {
    renderKey: `section-${slot.section.id}`,
    originalSectionId: slot.section.id,
    section: slot.section,
    hideDivider: slot.hideDivider,
    isContinuation: false,
  };
}

function createBlockFragmentSection({
  section,
  block,
  blockIndex,
}: {
  section: ResumeSection;
  block: ResumeBlock;
  blockIndex: number;
}): ResumeSection {
  const isFirstBlock = blockIndex === 0;
  return {
    ...section,
    id: `${section.id}__page-flow-block-${block.id}`,
    title: isFirstBlock ? section.title : '',
    description: isFirstBlock ? section.description : undefined,
    fixed: section.fixed,
    canHide: section.canHide,
    canDrag: false,
    canRemove: section.canRemove,
    canAddBlocks: section.canAddBlocks,
    canAddRows: section.canAddRows,
    canSortBlocks: section.canSortBlocks,
    allowedRowTypes: section.allowedRowTypes,
    blocks: [block],
  };
}

function createBlockRenderSlot({
  slot,
  block,
  blockIndex,
  isLastBlock,
}: {
  slot: SectionSlot;
  block: ResumeBlock;
  blockIndex: number;
  isLastBlock: boolean;
}): RenderedPageSlot {
  return {
    renderKey: `section-${slot.section.id}-block-${block.id}`,
    originalSectionId: slot.section.id,
    section: createBlockFragmentSection({
      section: slot.section,
      block,
      blockIndex,
    }),
    hideDivider: isLastBlock ? slot.hideDivider : true,
    isContinuation: blockIndex > 0,
  };
}

function getMeasuredHeight(element: HTMLElement | undefined) {
  if (!element) {
    return 0;
  }
  const rectHeight = element.getBoundingClientRect().height;
  const scrollHeight = element.scrollHeight;
  return Math.ceil(Math.max(rectHeight, scrollHeight)) + SLOT_HEIGHT_SAFETY_PX;
}

function getAvailableContentHeight(contentProbe: HTMLElement) {
  const directHeight = Math.ceil(
    Math.max(contentProbe.clientHeight, contentProbe.getBoundingClientRect().height)
  );
  if (directHeight > 100) {
    return Math.max(0, directHeight - PAGE_BOTTOM_SAFETY_PX);
  }
  const pageElement = contentProbe.parentElement;
  if (pageElement) {
    const pageStyles = window.getComputedStyle(pageElement);
    const pageHeight = Math.ceil(
      Math.max(pageElement.clientHeight, pageElement.getBoundingClientRect().height)
    );
    const paddingTop = Number.parseFloat(pageStyles.paddingTop) || 0;
    const paddingBottom = Number.parseFloat(pageStyles.paddingBottom) || 0;
    const calculatedContentHeight = pageHeight - paddingTop - paddingBottom;
    if (calculatedContentHeight > 100) {
      return Math.max(0, calculatedContentHeight - PAGE_BOTTOM_SAFETY_PX);
    }
  }
  return FALLBACK_A4_CONTENT_HEIGHT_PX;
}

function paginateMeasuredSlots({
  sectionSlots,
  mode,
  availableHeight,
  sectionHeights,
  blockHeights,
}: {
  sectionSlots: SectionSlot[];
  mode: PageFlowMode;
  availableHeight: number;
  sectionHeights: Map<string, number>;
  blockHeights: Map<string, number>;
}) {
  const pages: RenderedPageSlot[][] = [];
  let currentPage = createPage();
  let currentHeight = 0;

  function pushCurrentPage() {
    if (currentPage.length === 0) {
      return;
    }
    pages.push(currentPage);
    currentPage = createPage();
    currentHeight = 0;
  }

  function pushSlot(slot: RenderedPageSlot, measuredHeight: number) {
    const safeHeight = Math.max(0, measuredHeight);
    const remainingHeight = availableHeight - currentHeight;
    const shouldMoveToNextPage =
      currentPage.length > 0 && safeHeight > 0 && safeHeight > remainingHeight;
    if (shouldMoveToNextPage) {
      pushCurrentPage();
    }
    currentPage.push(slot);
    currentHeight += safeHeight;
  }

  for (const slot of sectionSlots) {
    if (!slot.section.visible) {
      continue;
    }
    const sectionRenderSlot = createSectionRenderSlot(slot);
    const sectionHeight = sectionHeights.get(slot.section.id) ?? 0;
    if (mode === 'section' || slot.section.blocks.length <= 1) {
      pushSlot(sectionRenderSlot, sectionHeight);
      continue;
    }
    const remainingHeight = availableHeight - currentHeight;
    const sectionWouldFit =
      currentPage.length === 0
        ? sectionHeight <= availableHeight
        : sectionHeight <= remainingHeight;
    if (sectionWouldFit) {
      pushSlot(sectionRenderSlot, sectionHeight);
      continue;
    }
    slot.section.blocks.forEach((block, blockIndex) => {
      const isLastBlock = blockIndex === slot.section.blocks.length - 1;
      const blockRenderSlot = createBlockRenderSlot({
        slot,
        block,
        blockIndex,
        isLastBlock,
      });
      const blockHeight = blockHeights.get(`${slot.section.id}:${block.id}`) ?? 0;
      pushSlot(blockRenderSlot, blockHeight);
    });
  }
  pushCurrentPage();
  return pages.length > 0 ? pages : [createPage()];
}

export default function ResumePagedView({
  sectionSlots,
  mode,
  onOpenSection,
  onRequestRemove,
}: Props) {
  const contentProbeRef = useRef<HTMLDivElement | null>(null);
  const sectionMeasureRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const blockMeasureRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const initialPages = useMemo(() => {
    return [
      sectionSlots
        .filter((slot) => slot.section.visible)
        .map((slot) => createSectionRenderSlot(slot)),
    ];
  }, [sectionSlots]);

  const [pages, setPages] = useState<RenderedPageSlot[][]>(initialPages);

  const viewportWidth = useSyncExternalStore(
    subscribeToResize,
    getViewportWidth,
    getServerViewportWidth
  );

  useEffect(() => {
    let firstFrameId: number | null = null;
    let secondFrameId: number | null = null;

    function measureAndPaginate() {
      const contentProbe = contentProbeRef.current;
      if (!contentProbe) {
        setPages(initialPages);
        return;
      }
      const availableHeight = getAvailableContentHeight(contentProbe);
      const sectionHeights = new Map<string, number>();
      const blockHeights = new Map<string, number>();
      sectionMeasureRefs.current.forEach((element, sectionId) => {
        sectionHeights.set(sectionId, getMeasuredHeight(element));
      });
      blockMeasureRefs.current.forEach((element, blockKey) => {
        blockHeights.set(blockKey, getMeasuredHeight(element));
      });
      const nextPages = paginateMeasuredSlots({
        sectionSlots,
        mode,
        availableHeight,
        sectionHeights,
        blockHeights,
      });
      setPages(nextPages);
    }

    firstFrameId = window.requestAnimationFrame(() => {
      secondFrameId = window.requestAnimationFrame(measureAndPaginate);
    });

    return () => {
      if (firstFrameId !== null) {
        window.cancelAnimationFrame(firstFrameId);
      }
      if (secondFrameId !== null) {
        window.cancelAnimationFrame(secondFrameId);
      }
    };
  }, [sectionSlots, mode, initialPages]);

  function openEditorFromClick({
    event,
    sectionId,
  }: {
    event: MouseEvent<HTMLDivElement>;
    sectionId: string;
  }) {
    if (isInteractiveTarget(event.target)) {
      return;
    }
    onOpenSection(sectionId);
  }

  function openEditorFromKeyboard({
    event,
    sectionId,
  }: {
    event: KeyboardEvent<HTMLDivElement>;
    sectionId: string;
  }) {
    if (event.key !== 'Enter' && event.key !== ' ') {
      return;
    }
    if (isInteractiveTarget(event.target)) {
      return;
    }
    event.preventDefault();
    onOpenSection(sectionId);
  }

  // Helper to create ref callback that returns void
  const createSectionRef = (sectionId: string) => (node: HTMLDivElement | null) => {
    if (node) {
      sectionMeasureRefs.current.set(sectionId, node);
    } else {
      sectionMeasureRefs.current.delete(sectionId);
    }
  };

  const createBlockRef = (blockKey: string) => (node: HTMLDivElement | null) => {
    if (node) {
      blockMeasureRefs.current.set(blockKey, node);
    } else {
      blockMeasureRefs.current.delete(blockKey);
    }
  };


  /* const isMobile = viewportWidth < 768; */
  // Only scale on truly small mobile screens (not tablets or small laptops)
  const isMobile = viewportWidth < 480;
  const mobilePadding = 16;
  const availableMobileWidth = viewportWidth - mobilePadding;
  const scale = isMobile ? Math.min(1, availableMobileWidth / A4_WIDTH_PX) : 1;
  
  return (
    <div
      className={styles.mobileViewportWrapper}
      style={
        isMobile
          ? ({
              '--mobile-scale': scale,
              '--mobile-page-width': `${A4_WIDTH_PX}px`,
              '--mobile-page-height': `${A4_HEIGHT_PX}px`,
              '--mobile-page-count': pages.length,
            } as React.CSSProperties)
          : undefined
      }
      data-mobile={isMobile ? 'true' : 'false'}
    >
      <div className={styles.measurementLayer} aria-hidden="true">
        <div className={styles.measurementProbePage}>
          <div ref={contentProbeRef} className={styles.measurementProbeContent} />
        </div>
        <div className={styles.measurementList}>
          {sectionSlots
            .filter((slot) => slot.section.visible)
            .map((slot) => (
              <div
                key={`measure-section-${slot.section.id}`}
                ref={createSectionRef(slot.section.id)}
                className={styles.measurementItem}
              >
                <EditableSection
                  section={slot.section}
                  mode="view"
                  hideDivider={slot.hideDivider}
                  canEditTitle={false}
                  onChange={() => undefined}
                  onEnterEditMode={() => undefined}
                  onExitEditMode={() => undefined}
                  onRequestRemove={onRequestRemove}
                />
              </div>
            ))}
          {sectionSlots
            .filter((slot) => slot.section.visible)
            .flatMap((slot) =>
              slot.section.blocks.map((block, blockIndex) => {
                const fragmentSection = createBlockFragmentSection({
                  section: slot.section,
                  block,
                  blockIndex,
                });
                const blockKey = `${slot.section.id}:${block.id}`;
                return (
                  <div
                    key={`measure-block-${slot.section.id}-${block.id}`}
                    ref={createBlockRef(blockKey)}
                    className={styles.measurementItem}
                  >
                    <EditableSection
                      section={fragmentSection}
                      mode="view"
                      hideDivider={blockIndex > 0 ? true : slot.hideDivider}
                      canEditTitle={false}
                      onChange={() => undefined}
                      onEnterEditMode={() => undefined}
                      onExitEditMode={() => undefined}
                      onRequestRemove={onRequestRemove}
                    />
                  </div>
                );
              })
            )}
        </div>
      </div>

      <div
        className={styles.resumePages}
        data-page-count={pages.length}
        data-flow-mode={mode}
      >
        {pages.map((pageSlots, pageIndex) => (
          <article
            key={`resume-page-${pageIndex}`}
            className={styles.resumePage}
            aria-label={`Resume page ${pageIndex + 1}`}
          >
            <span className={styles.pageNumber}>Page {pageIndex + 1}</span>
            <div className={styles.resumePageContent}>
              {pageSlots.map((slot) => (
                <div
                  key={slot.renderKey}
                  className={styles.sectionSlot}
                  data-section-id={slot.originalSectionId}
                  data-continuation={slot.isContinuation ? 'true' : 'false'}
                  tabIndex={0}
                  role="button"
                  onClick={(event) =>
                    openEditorFromClick({
                      event,
                      sectionId: slot.originalSectionId,
                    })
                  }
                  onKeyDown={(event) =>
                    openEditorFromKeyboard({
                      event,
                      sectionId: slot.originalSectionId,
                    })
                  }
                >
                  <EditableSection
                    section={slot.section}
                    mode="view"
                    hideDivider={slot.hideDivider}
                    canEditTitle={false}
                    onChange={() => undefined}
                    onEnterEditMode={() => onOpenSection(slot.originalSectionId)}
                    onExitEditMode={() => undefined}
                    onRequestRemove={onRequestRemove}
                  />
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}