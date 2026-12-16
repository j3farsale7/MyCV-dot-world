'use client';

import {
  forwardRef,
  useEffect,
  useRef,
  useSyncExternalStore,
  type CSSProperties,
  type MutableRefObject,
} from 'react';
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DraggableAttributes,
  type DraggableSyntheticListeners,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cx } from '@/components/CoreComponents/classNames';
import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import SectionControlRow from './SectionControlRow';
import { canSectionDrag } from './controlPanelHelpers';
import styles from '../EditableResumeControlPanel.module.css';

type Props = {
  sections: ResumeSection[];
  onToggleSection: (sectionId: string, visible: boolean) => void;
  onRemoveSection: (sectionId: string) => void;
  onReorderSections: (activeId: string, overId: string) => void;
};

function useIsClient() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

export default function SortableSectionList({
  sections,
  onToggleSection,
  onRemoveSection,
  onReorderSections,
}: Props) {
  const isClient = useIsClient();
  if (!isClient) {
    return (
      <>
        {sections.map((section) => (
          <SectionControlRow
            key={section.id}
            section={section}
            onToggleSection={onToggleSection}
            onRemoveSection={onRemoveSection}
          />
        ))}
      </>
    );
  }
  return (
    <SortableSectionListDnd
      sections={sections}
      onToggleSection={onToggleSection}
      onRemoveSection={onRemoveSection}
      onReorderSections={onReorderSections}
    />
  );
}

function SortableSectionListDnd({
  sections,
  onToggleSection,
  onRemoveSection,
  onReorderSections,
}: Props) {
  const lockedElementsRef = useRef<HTMLElement[]>([]);

  // 1. Bulletproof Touch Sensors for Mobile
  const sensors = useSensors(
    useSensor(MouseSensor),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 100,      // User must hold for 100ms to initiate drag
        tolerance: 5,    // Allows slight finger shake without cancelling
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const sectionIds = sections.map((section) => section.id);

  // 2. Lock ALL scrollable ancestors to prevent @dnd-kit from cancelling the drag
  function handleDragStart() {
    document.body.style.overflow = 'hidden';
    const allElements = document.querySelectorAll('*');
    allElements.forEach((el) => {
      if (el instanceof HTMLElement && el !== document.body) {
        const style = window.getComputedStyle(el);
        if (
          style.overflow === 'auto' || style.overflow === 'scroll' || 
          style.overflowY === 'auto' || style.overflowY === 'scroll' ||
          style.overflowX === 'auto' || style.overflowX === 'scroll'
        ) {
          lockedElementsRef.current.push(el);
          el.style.overflow = 'hidden';
        }
      }
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    // Restore scrolling
    document.body.style.overflow = '';
    lockedElementsRef.current.forEach(el => el.style.removeProperty('overflow'));
    lockedElementsRef.current = [];

    const { active, over } = event;
    if (!over) return;
    onReorderSections(String(active.id), String(over.id));
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <SortableContext
        items={sectionIds}
        strategy={verticalListSortingStrategy}
      >
        {sections.map((section) => (
          <SortableSectionItem
            key={section.id}
            section={section}
            onToggleSection={onToggleSection}
            onRemoveSection={onRemoveSection}
          />
        ))}
      </SortableContext>
    </DndContext>
  );
}

type SortableSectionItemProps = {
  section: ResumeSection;
  onToggleSection: (sectionId: string, visible: boolean) => void;
  onRemoveSection: (sectionId: string) => void;
};

function SortableSectionItem({
  section,
  onToggleSection,
  onRemoveSection,
}: SortableSectionItemProps) {
  const isDraggable = canSectionDrag(section);
  const displayLabel = section.title.trim() || 'Untitled section';
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: section.id,
    disabled: !isDraggable,
  });

  const rowStyle: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const dragHandle = (
    <ControlPanelDragHandle
      ref={setActivatorNodeRef}
      disabled={!isDraggable}
      displayLabel={displayLabel}
      attributes={attributes}
      listeners={listeners}
    />
  );

  return (
    <SectionControlRow
      ref={setNodeRef}
      section={section}
      style={rowStyle}
      isDragging={isDragging}
      dragHandle={dragHandle}
      onToggleSection={onToggleSection}
      onRemoveSection={onRemoveSection}
    />
  );
}

// Strictly typed props to satisfy ESLint and TypeScript
type ControlPanelDragHandleProps = {
  disabled: boolean;
  displayLabel: string;
  attributes: DraggableAttributes;
  listeners?: DraggableSyntheticListeners;
};

const ControlPanelDragHandle = forwardRef<HTMLButtonElement, ControlPanelDragHandleProps>(
  function ControlPanelDragHandle({ disabled, displayLabel, attributes, listeners }, ref) {
    const localRef = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
      const node = localRef.current;
      if (!node) return;

      const freezeScroll = () => {
        let el: HTMLElement | null = node;
        while (el) {
          const style = window.getComputedStyle(el);
          const isScrollable =
            style.overflow === 'auto' ||
            style.overflow === 'scroll' ||
            style.overflowY === 'auto' ||
            style.overflowY === 'scroll' ||
            style.overflowX === 'auto' ||
            style.overflowX === 'scroll';

          if (isScrollable && el.dataset.scrollFrozen === undefined) {
            el.dataset.scrollFrozen = el.style.overflow || 'none';
            el.style.overflow = 'hidden';
          }
          el = el.parentElement;
        }
      };

      const unfreezeScroll = () => {
        let el: HTMLElement | null = node;
        while (el) {
          if (el.dataset.scrollFrozen !== undefined) {
            const original = el.dataset.scrollFrozen;
            if (original === 'none') {
              el.style.removeProperty('overflow');
            } else {
              el.style.overflow = original;
            }
            delete el.dataset.scrollFrozen;
          }
          el = el.parentElement;
        }
      };

      node.addEventListener('touchstart', freezeScroll, { passive: true });
      node.addEventListener('pointerdown', freezeScroll);
      node.addEventListener('touchend', unfreezeScroll);
      node.addEventListener('touchcancel', unfreezeScroll);
      node.addEventListener('pointerup', unfreezeScroll);
      node.addEventListener('pointercancel', unfreezeScroll);

      return () => {
        node.removeEventListener('touchstart', freezeScroll);
        node.removeEventListener('pointerdown', freezeScroll);
        node.removeEventListener('touchend', unfreezeScroll);
        node.removeEventListener('touchcancel', unfreezeScroll);
        node.removeEventListener('pointerup', unfreezeScroll);
        node.removeEventListener('pointercancel', unfreezeScroll);
      };
    }, []);

    return (
      <button
        ref={(node) => {
          localRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            (ref as MutableRefObject<HTMLButtonElement | null>).current = node;
          }
        }}
        type="button"
        disabled={disabled}
        className={cx(
          styles.dragHandle,
          disabled && styles.dragHandleDisabled
        )}
        aria-label={`Drag ${displayLabel}`}
        {...attributes}
        {...listeners}
      >
        <span 
          aria-hidden="true" 
          style={{ 
            pointerEvents: 'none', 
            userSelect: 'none', 
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none'
          }}
        >
          ::
        </span>
      </button>
    );
  }
);