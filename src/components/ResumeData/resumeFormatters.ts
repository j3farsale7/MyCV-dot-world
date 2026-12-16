import type {
  DateRow,
  LocationRow,
  ResumeBlock,
  ResumeRow,
} from './resumeTypes';

export function formatMonthYear(value: string | undefined | null) {
  if (!value) {
    return '';
  }
  const parts = value.split('-').map(Number);
  const year = parts[0];
  const month = parts[1];
  if (!year || !month) {
    return value;
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1));
}

export function formatDateRow(row: DateRow) {
  const from = formatMonthYear(row.from);
  const until = row.present ? (row.presentLabel || 'Present') : formatMonthYear(row.until);
  return [from, until].filter(Boolean).join(' – ');
}

export function formatLocationRow(row: LocationRow) {
  if (row.remote) {
    return 'Remote';
  }
  return [row.city, row.state, row.country].filter(Boolean).join(', ');
}

export function isRowEmpty(row: ResumeRow) {
  if (row.visible === false) {
    return true;
  }
  switch (row.type) {
    case 'nameRow':
      return ![
        row.prefix,
        row.firstName,
        row.middleName,
        row.lastName,
      ].some(Boolean);
    case 'contactRow':
      return ![
        row.city,
        row.state,
        row.country,
        row.phone,
        row.email,
        ...(row.links ?? []).map((link) => link?.url),
      ].some(Boolean);
    case 'titleRow':
      return !(row.primary?.trim()) && !(row.secondary?.trim());
    case 'dateRow':
      return !(row.from?.trim()) && !(row.until?.trim()) && !row.present;
    case 'locationRow':
      return !(row.city?.trim()) && !(row.state?.trim()) && !(row.country?.trim()) && !row.remote;
    case 'bulletList':
      return !(row.bullets ?? []).some((bullet) => bullet?.text?.trim());
    case 'languageRow':
      return !(row.name?.trim());
    case 'infoRow':
      return !(row.label?.trim()) && !(row.value?.trim());
    case 'linkRow':
      return !(row.label?.trim()) && !(row.url?.trim());
    case 'textRow':
      return !(row.text?.trim());
    case 'ageRow':
      return !(row.age?.trim());
    case 'photoRow':
      return !row.src;
    case 'tagsRow':
      return !(row.tags ?? []).some((tag) => tag?.trim());  
    case 'titleDateRow':
      return !(row.title?.trim()) && !(row.dateFrom?.trim()) && !row.present;

    case 'subtitleLocationRow':
      return !(row.subtitle?.trim()) && !(row.location?.trim());      
    case 'other':
      return true;
    default:
      return true;
  }
}

export function isBlockEmpty(block: ResumeBlock) {
  return block.rows.every(isRowEmpty);
}

export function getBlockSortValue(block: ResumeBlock) {
  const dateRow = block.rows.find((row): row is DateRow => row.type === 'dateRow');
  if (!dateRow) {
    return 0;
  }
  if (dateRow.present) {
    return Number.POSITIVE_INFINITY;
  }
  return Number((dateRow.until || dateRow.from || '0000-00').replace('-', ''));
}