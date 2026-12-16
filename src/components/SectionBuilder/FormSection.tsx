// src/components/SectionBuilder/FormSection.tsx
'use client';
import { useMemo, type ReactNode } from 'react';
import { Plus, EyeOff, ArrowDownUp, GripVertical } from 'lucide-react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { useResumeEditorContext } from '@/components/features/ResumeEditor/ResumeEditorProvider';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Button from '@/components/CoreComponents/Button';
import { cx } from '@/components/CoreComponents/classNames';
import coreStyles from '@/components/CoreComponents/CoreComponents.module.css';
import type {
  ResumeBlock,
  ResumeRowType,
  ResumeSection,
} from '@/components/ResumeData/resumeTypes';
import { createSectionBlock } from '@/components/ResumeData/createSectionBlock';
import {
  areBlocksSortedByDateDesc,
  sortBlocksByDateDesc,
} from '@/components/ResumeData/resumeActions';
import { scrollAndFocus } from '@/utils/scrollAndFocus';
import {
  AddButton,
  RemoveButton,
  TextInputField,
} from './PrimaryComponents';
import FormBlock from './BlockComponents/FormBlock';
import type { RowTypeOption } from './BlockComponents/FormBlockToolbar';
import styles from './FormSection.module.css';

type Props = {
  section: ResumeSection;
  hideDivider?: boolean;
  dragHandle?: ReactNode;   // ← for section DnD in control panel (unused here)
  rowOptions?: RowTypeOption[];
  canEditTitle?: boolean;
  onChange: (section: ResumeSection) => void;
  onDone: () => void;
  onRequestHide?: () => void;
  onRequestRemove?: () => void;
};

function getRowOptionLabel(type: ResumeRowType) {
  switch (type) {
    case 'titleRow': return '+ Title row';
    case 'dateRow': return '+ Date row';
    case 'locationRow': return '+ Location row';
    case 'bulletList': return '+ Bullets block';
    case 'languageRow': return '+ Language row';
    case 'infoRow': return '+ Title/content row';
    case 'linkRow': return '+ Link';
    case 'textRow': return '+ Text block';
    case 'nameRow': return '+ Name row';
    case 'ageRow': return '+ Age row';
    case 'contactRow': return '+ Contact row';
    case 'photoRow': return '+ Photo row';
    case 'tagsRow': return '+ Tags';
    case 'titleDateRow': return '+ Title & Date';
    case 'subtitleLocationRow': return '+ Subtitle & Location';
    case 'other':
    default:
      return '';
  }
}

function createRowOptionsFromTypes(types: ResumeRowType[]): RowTypeOption[] {
  return types
    .filter((type) => type !== 'other')
    .map((type) => ({
      type,
      label: getRowOptionLabel(type),
      icon: null,
    }));
}

/* ── Sortable Block Item ────────────────────────────────────── */
type SortableBlockItemProps = {
  block: ResumeBlock;
  index: number;
  canAddRows: boolean;
  canRemoveBlock: boolean;
  rowOptions?: RowTypeOption[];
  sectionType: ResumeSection['type'];
  onUpdate: (block: ResumeBlock) => void;
  onRemove: () => void;
};

function SortableBlockItem({ block, index, canAddRows, canRemoveBlock, rowOptions, sectionType, onUpdate, onRemove }: SortableBlockItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

const dragHandle = (
  <button
    ref={setActivatorNodeRef}
    type="button"
    data-drag-handle="true"
    className={styles.blockDragHandle}
    style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', overscrollBehavior: 'none' }}
    aria-label="Drag to reorder block"
    {...attributes}
    {...listeners}
  >
    <GripVertical size={16} />
  </button>
);

  return (
    <div ref={setNodeRef} style={style}>
      <FormBlock
        block={block}
        index={index}
        canAddRows={canAddRows}
        canRemoveRows={canAddRows}
        canRemoveBlock={canRemoveBlock}
        rowOptions={rowOptions}
        sectionType={sectionType}
        dragHandle={dragHandle}
        onChange={onUpdate}
        onRemove={onRemove}
      />
    </div>
  );
}

/* ── Main FormSection ───────────────────────────────────────── */
export default function FormSection({
  section,
  hideDivider = false,
  dragHandle,   // not used for block DnD, only for section DnD in panel
  rowOptions,
  canEditTitle = true,
  onChange,
  onDone,
  onRequestHide,
  onRequestRemove,
}: Props) {
  const { setIsDragging } = useResumeEditorContext();
  const canAddBlocks = section.canAddBlocks !== false;
  const canRemoveSection = section.canRemove === true && !section.fixed;
  const canHideSection = section.canHide !== false && !section.fixed;
  const canSortBlocks = section.canSortBlocks === true;
  const canAddRows = section.type === 'identity' ? true : (section.canAddRows !== false);
  const isSortedByDate = areBlocksSortedByDateDesc(section.blocks);
  const shouldShowSectionHeader = section.type !== 'identity';

const sensors = useSensors(
  useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
);

  const blockIds = useMemo(() => section.blocks.map(b => b.id), [section.blocks]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = section.blocks.findIndex(b => b.id === active.id);
    const newIndex = section.blocks.findIndex(b => b.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const nextBlocks = [...section.blocks];
    const [moved] = nextBlocks.splice(oldIndex, 1);
    nextBlocks.splice(newIndex, 0, moved);
    onChange({ ...section, blocks: nextBlocks });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onDone();
  }

  function updateSectionTitle(title: string) {
    onChange({ ...section, title });
  }

  function updateBlock(nextBlock: ResumeBlock) {
    onChange({
      ...section,
      blocks: section.blocks.map(b => (b.id === nextBlock.id ? nextBlock : b)),
    });
  }

  function addBlock() {
    const newBlock = createSectionBlock(section);
    onChange({ ...section, blocks: [...section.blocks, newBlock] });
    scrollAndFocus(`block-${newBlock.id}`);
  }

  function removeBlock(blockId: string) {
    onChange({
      ...section,
      blocks: section.blocks.filter(b => b.id !== blockId),
    });
  }

  function sortBlocks() {
    onChange({ ...section, blocks: sortBlocksByDateDesc(section.blocks) });
  }

  function getBlockRowOptions(): RowTypeOption[] | undefined {
    if (rowOptions) return rowOptions;
    if (section.allowedRowTypes) return createRowOptionsFromTypes(section.allowedRowTypes);
    return undefined;
  }

  const enableBlockDnD = canSortBlocks && section.blocks.length > 1;

  const renderBlocks = () => {
    if (section.blocks.length === 0) {
      return <p className={styles.emptySection}>This section has no blocks yet.</p>;
    }

    const blockElements = section.blocks.map((block, idx) => {
      if (enableBlockDnD) {
        return (
          <SortableBlockItem
            key={block.id}
            block={block}
            index={idx}
            canAddRows={canAddRows}
            canRemoveBlock={canAddBlocks && section.blocks.length > 1}
            rowOptions={getBlockRowOptions()}
            sectionType={section.type}
            onUpdate={updateBlock}
            onRemove={() => removeBlock(block.id)}
          />
        );
      }

      return (
        <FormBlock
          key={block.id}
          block={block}
          index={idx}
          canAddRows={canAddRows}
          canRemoveRows={canAddRows}
          canRemoveBlock={canAddBlocks && section.blocks.length > 1}
          rowOptions={getBlockRowOptions()}
          sectionType={section.type}
          onChange={updateBlock}
          onRemove={() => removeBlock(block.id)}
        />
      );
    });

    if (enableBlockDnD) {
      return (
        <DndContext 
  sensors={sensors} 
  collisionDetection={closestCenter} 
  onDragStart={() => setIsDragging(true)}
  onDragEnd={(e) => { setIsDragging(false); handleDragEnd(e); }}
  onDragCancel={() => setIsDragging(false)}
>
          <SortableContext items={blockIds} strategy={verticalListSortingStrategy}>
            <div className={styles.blockList}>
              {blockElements}
            </div>
          </SortableContext>
        </DndContext>
      );
    }

    return <div className={styles.blockList}>{blockElements}</div>;
  };

  return (
    <>
      <section
        className={cx(coreStyles.coreTheme, styles.formSection)}
        data-section-id={section.id}
        data-section-type={section.type}
      >
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.sectionShell}>
            {shouldShowSectionHeader && (
              <header
                className={cx(
                  styles.header,
                  dragHandle ? styles.headerWithDrag : undefined
                )}
              >
                {dragHandle && (
                  <div className={styles.dragColumn}>
                    {dragHandle}
                  </div>
                )}
                <div className={styles.titleColumn}>
                  {canEditTitle ? (
                    <TextInputField
                      value={section.title}
                      placeholder="Section title"
                      variant="title"
                      inputClassName={styles.titleInput}
                      onChange={updateSectionTitle}
                    />
                  ) : (
                    <h2 className={styles.sectionTitle}>
                      {section.title}
                    </h2>
                  )}
                  {section.description && (
                    <p className={styles.sectionMeta}>
                      {section.description}
                    </p>
                  )}
                  {section.fixed && (
                    <p className={styles.disabledNote}>
                      This section is fixed.
                    </p>
                  )}
                </div>
                <div className={styles.controls}>
                  {canSortBlocks && !isSortedByDate && (
                    <Button
                      type="button"
                      variant="outline-primary"
                      icon={<ArrowDownUp size={14} />}
                      onClick={sortBlocks}
                    >
                      Sort by date
                    </Button>
                  )}
                  {canHideSection && onRequestHide && (
                    <Button
                      type="button"
                      variant="outline-primary"
                      icon={<EyeOff size={14} />}
                      onClick={onRequestHide}
                    >
                      Hide section
                    </Button>
                  )}
                  {canRemoveSection && onRequestRemove && (
                    <RemoveButton
                      ariaLabel={`Remove ${section.title}`}
                      onClick={onRequestRemove}
                    />
                  )}
                  {canAddBlocks && (
                    <AddButton
                      variant="outline-primary"
                      icon={<Plus size={14} />}
                      onClick={addBlock}
                    >
                      Add Block
                    </AddButton>
                  )}
                </div>
              </header>
            )}
            {renderBlocks()}
            <footer className={styles.footerActions}>
              <div className={styles.leftActions} />
            </footer>
          </div>
        </form>
      </section>
      {!hideDivider && <hr className={styles.divider} />}
    </>
  );
}