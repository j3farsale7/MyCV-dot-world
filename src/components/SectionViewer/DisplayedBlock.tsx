import type {
  BulletListRow,
  DateRow,
  InfoRow,
  LanguageRow,
  LinkRow,
  LocationRow,
  PhotoRow,
  ResumeBlock,
  ResumeRow,
  ResumeSection,
  TextRow,
  TitleRow,
  TagsRow
} from '@/components/ResumeData/resumeTypes';
import {
  formatDateRow,
  formatLocationRow,
  isBlockEmpty,
  isRowEmpty,
} from '@/components/ResumeData/resumeFormatters';
import ResumeRowView from './RowComponents/ResumeRowView';
import TitleRowView from './RowComponents/TitleRowView';
import BulletListView from './RowComponents/BulletListView';
import InfoRowView from './RowComponents/InfoRowView';
import LinkRowView from './RowComponents/LinkRowView';
import TextRowView from './RowComponents/TextRowView';
import PhotoRowView from './RowComponents/PhotoRowView';
import styles from './DisplayedSection.module.css';

type Props = {
  block: ResumeBlock;
  sectionType: ResumeSection['type'];
};

function getRowsByType<T extends ResumeRow['type']>(
  block: ResumeBlock,
  type: T
): Array<Extract<ResumeRow, { type: T }>> {
  return block.rows.filter(
    (row): row is Extract<ResumeRow, { type: T }> => row.type === type
  );
}

function getFirstRowByType<T extends ResumeRow['type']>(
  block: ResumeBlock,
  type: T
): Extract<ResumeRow, { type: T }> | undefined {
  return getRowsByType(block, type)[0];
}

function renderMetaLine({
  locationRows,
  dateRows,
}: {
  locationRows: LocationRow[];
  dateRows: DateRow[];
}) {
  const metaParts = [
    ...locationRows
      .filter((row) => !isRowEmpty(row))
      .map(formatLocationRow)
      .filter(Boolean),
    ...dateRows
      .filter((row) => !isRowEmpty(row))
      .map(formatDateRow)
      .filter(Boolean),
  ];

  if (metaParts.length === 0) {
    return null;
  }

  return (
    <div className={styles.metaLine}>
      {metaParts.join(' | ')}
    </div>
  );
}

function renderLanguageSummary(languageRows: LanguageRow[]) {
  const languages = languageRows
    .filter((row) => !isRowEmpty(row))
    .map((row) => `${row.name}${row.level ? ` (${row.level})` : ''}`);

  if (languages.length === 0) {
    return null;
  }

  return (
    <div className={styles.languageLine}>
      <strong className={styles.infoLabel}>Languages:</strong>{' '}
      {languages.join(', ')}
    </div>
  );
}

function renderSequentialRows(rows: ResumeRow[]) {
  return rows.map((row) => (
    <ResumeRowView
      key={row.id}
      row={row}
    />
  ));
}

function DisplayedIdentityBlock({ block }: { block: ResumeBlock }) {
  const photoRow = getFirstRowByType(block, 'photoRow');
  const nonPhotoRows = block.rows.filter((row) => row.type !== 'photoRow');

  return (
    <article
      className={`${styles.block} ${styles.identityRow}`}
      data-block-id={block.id}
      data-block-type={block.type}
    >
      <div className={styles.identityText}>
        {renderSequentialRows(nonPhotoRows)}
      </div>

      {photoRow && !isRowEmpty(photoRow) && (
        <div className={styles.identityPhotoColumn}>
          <PhotoRowView row={photoRow as PhotoRow} />
        </div>
      )}
    </article>
  );
}

function DisplayedListBlock({ block }: { block: ResumeBlock }) {
  const languageRows = getRowsByType(block, 'languageRow');
  const otherRows = block.rows.filter((row) => row.type !== 'languageRow');

  return (
    <article
      className={styles.block}
      data-block-id={block.id}
      data-block-type={block.type}
    >
      {renderLanguageSummary(languageRows)}
      {renderSequentialRows(otherRows)}
    </article>
  );
}

function DisplayedTextBlock({ block }: { block: ResumeBlock }) {
  const textRows = getRowsByType(block, 'textRow');

  return (
    <article
      className={styles.block}
      data-block-id={block.id}
      data-block-type={block.type}
    >
      {textRows.map((row) => (
        <TextRowView
          key={row.id}
          row={row as TextRow}
        />
      ))}
    </article>
  );
}

function DisplayedStandardBlock({
  block,
  sectionType,
}: {
  block: ResumeBlock;
  sectionType: ResumeSection['type'];
}) {
  return (
    <article
      className={styles.block}
      data-block-id={block.id}
      data-block-type={block.type}
    >
      {block.rows.map((row) => (
        <ResumeRowView key={row.id} row={row} />
      ))}
    </article>
  );
}

export default function DisplayedBlock({
  block,
  sectionType,
}: Props) {
  if (isBlockEmpty(block)) {
    return null;
  }

  if (block.type === 'identityBlock') {
    return <DisplayedIdentityBlock block={block} />;
  }

  if (block.type === 'textBlock') {
    return <DisplayedTextBlock block={block} />;
  }

  if (block.type === 'listBlock') {
    return <DisplayedListBlock block={block} />;
  }

  return (
    <DisplayedStandardBlock
      block={block}
      sectionType={sectionType}
    />
  );
}