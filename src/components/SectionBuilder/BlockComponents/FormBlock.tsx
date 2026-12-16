// src/components/SectionBuilder/BlockComponents/FormBlock.tsx
'use client';
import { ReactNode } from 'react';
import { useMemo } from 'react';
import { Trash2, GripVertical } from 'lucide-react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  closestCenter,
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
import { scrollAndFocus } from '@/utils/scrollAndFocus';
import Button from '@/components/CoreComponents/Button';
import type {
  ResumeBlock,
  ResumeRow,
  ResumeRowType,
  ResumeSection,
} from '@/components/ResumeData/resumeTypes';
import { createEmptyRow } from '@/components/ResumeData/createEmptyRow';
import { RemoveButton } from '@/components/SectionBuilder/PrimaryComponents';
import ResumeRowEditor from '@/components/SectionBuilder/RowComponents/ResumeRowEditor';
import FormBlockToolbar, {
  defaultCustomRowOptions,
  type RowTypeOption,
} from './FormBlockToolbar';
import styles from './FormBlock.module.css';

type Props = {
  block: ResumeBlock;
  index?: number;
  canAddRows?: boolean;
  canRemoveRows?: boolean;
  canRemoveBlock?: boolean;
  rowOptions?: RowTypeOption[];
  sectionType?: ResumeSection['type'];
  onChange: (block: ResumeBlock) => void;
  onRemove?: () => void;
  dragHandle?: ReactNode;
};

function getBlockTitle(block: ResumeBlock, index: number) {
  switch (block.type) {
    case 'identityBlock': return 'Identity';
    case 'textBlock': return 'Text block';
    case 'listBlock': return 'List block';
    case 'standardBlock': return `Block ${index + 1}`;
    default: return `Block ${index + 1}`;
  }
}

function isCompactBlock(block: ResumeBlock) {
  return block.type === 'listBlock';
}

/* ── Sortable Row Item ────────────────────────────────────── */
type SortableRowItemProps = {
  row: ResumeRow;
  canRemove: boolean;
  onUpdate: (nextRow: ResumeRow) => void;
  onRemove?: () => void;
};

function SortableRowItem({ row, canRemove, onUpdate, onRemove }: SortableRowItemProps) {
  const isDraggable = true; // identity rows can be disabled later

  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: row.id, disabled: !isDraggable });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} className={styles.rowSlot}>
      <div className={styles.rowDragWrapper}>
<button
  ref={setActivatorNodeRef}
  type="button"
  data-drag-handle="true"
  className={styles.rowDragHandle}
  style={{ touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', overscrollBehavior: 'none' }}
  aria-label="Drag to reorder"
  {...attributes}
  {...listeners}
>
  <GripVertical size={14} />
</button>
        <div className={styles.rowEditorContent}>
          <ResumeRowEditor
            row={row}
            onChange={onUpdate}
            onRemove={canRemove ? onRemove : undefined}
          />
        </div>
      </div>
    </div>
  );
}

/* ── Main FormBlock ───────────────────────────────────────── */
export default function FormBlock({
  block,
  index = 0,
  canAddRows = true,
  canRemoveRows = true,
  canRemoveBlock = true,
  rowOptions = defaultCustomRowOptions,
  sectionType,
  dragHandle,
  onChange,
  onRemove,
}: Props) {
const { setIsDragging } = useResumeEditorContext();
const sensors = useSensors(
  useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
  useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
);

  const rowIds = useMemo(() => block.rows.map((r) => r.id), [block.rows]);

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = block.rows.findIndex((r) => r.id === active.id);
    const newIndex = block.rows.findIndex((r) => r.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const nextRows = [...block.rows];
    const [moved] = nextRows.splice(oldIndex, 1);
    nextRows.splice(newIndex, 0, moved);
    onChange({ ...block, rows: nextRows });
  }

  function updateRow(nextRow: ResumeRow) {
    onChange({
      ...block,
      rows: block.rows.map((row) => (row.id === nextRow.id ? nextRow : row)),
    });
  }

  function addRow(type: ResumeRowType) {
    const newRow = createEmptyRow(type);
    onChange({ ...block, rows: [...block.rows, newRow] });
    scrollAndFocus(`row-${newRow.id}`);
  }

  function removeRow(rowId: string) {
    onChange({
      ...block,
      rows: block.rows.filter((row) => row.id !== rowId),
    });
  }

  const enableDrag = block.type !== 'identityBlock' && block.rows.length > 1;

  function renderRows() {
    if (block.rows.length === 0) {
      return <p className={styles.emptyBlock}>This block is empty. Add a row below.</p>;
    }

    const rowsContent = block.rows.map((row) => (
      <SortableRowItem
        key={row.id}
        row={row}
        canRemove={canRemoveRows}
        onUpdate={updateRow}
        onRemove={() => removeRow(row.id)}
      />
    ));

    if (enableDrag) {
      return (
        <DndContext 
  sensors={sensors} 
  collisionDetection={closestCenter} 
  onDragStart={() => setIsDragging(true)}
  onDragEnd={(e) => { setIsDragging(false); handleDragEnd(e); }}
  onDragCancel={() => setIsDragging(false)}
>
          <SortableContext items={rowIds} strategy={verticalListSortingStrategy}>
            <div className={isCompactBlock(block) ? `${styles.rowList} ${styles.compactRowList}` : styles.rowList}>
              {rowsContent}
            </div>
          </SortableContext>
        </DndContext>
      );
    }

    return (
      <div className={isCompactBlock(block) ? `${styles.rowList} ${styles.compactRowList}` : styles.rowList}>
        {rowsContent}
      </div>
    );
  }

  // Identity block still uses the special layout but without drag
  function renderIdentityRows() {
    const photoRows = block.rows.filter((row) => row.type === 'photoRow');
    const mainRows = block.rows.filter((row) => row.type !== 'photoRow');

    const mainContent = mainRows.map((row) => (
      <div key={row.id} className={styles.rowSlot} data-focus-id={`row-${row.id}`}>
        <ResumeRowEditor
          row={row}
          onChange={updateRow}
          onRemove={
            row.id === 'identity-name' ||
            row.id === 'identity-age' ||
            row.id === 'identity-contact' ||
            row.id === 'identity-photo'
              ? undefined
              : () => removeRow(row.id)
          }
        />
      </div>
    ));

    return (
      <div className={styles.identityLayout}>
        <div className={styles.identityMainRows}>{mainContent}</div>
        {photoRows.length > 0 && (
          <div className={styles.identityPhotoRows}>
            {photoRows.map((row) => (
              <div key={row.id} className={styles.rowSlot}>
                <ResumeRowEditor
                  row={row}
                  onChange={updateRow}
                  onRemove={() => removeRow(row.id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <article
      className={styles.formBlock}
      data-block-id={block.id}
      data-block-type={block.type}
      data-focus-id={`block-${block.id}`}
    >
      <header className={styles.blockHeader}>
        {dragHandle && <span className={styles.blockDragHandle}>{dragHandle}</span>}
        <h3 className={styles.blockTitle}>{getBlockTitle(block, index)}</h3>
        {canRemoveBlock && onRemove && (
          <Button
            type="button"
            variant="outline-danger"
            size="compact"
            icon={<Trash2 size={13} strokeWidth={2} />}
            aria-label={`Remove ${getBlockTitle(block, index)}`}
            onClick={onRemove}
            className={styles.removeBlockButton}
          >
            Remove Block
          </Button>
        )}
      </header>

      <div className={block.type === 'textBlock' ? styles.textLayout : block.type === 'listBlock' ? styles.listLayout : styles.standardLayout}>
        {block.type === 'identityBlock' ? renderIdentityRows() : renderRows()}
      </div>

      {canAddRows && (
        <FormBlockToolbar options={rowOptions} onAddRow={addRow} />
      )}
    </article>
  );
}