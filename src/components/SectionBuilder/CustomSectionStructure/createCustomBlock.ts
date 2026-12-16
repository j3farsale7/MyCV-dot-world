import type {
  ResumeBlock,
  ResumeRow,
  ResumeRowType,
} from '@/components/ResumeData/resumeTypes';
import { createClientId } from '@/utils/createClientId';
import {
  createCustomRow,
  createProfessionalCustomBlockRows,
} from './createCustomRow';

type CreateCustomBlockOptions = {
  rows?: ResumeRow[];
  rowTypes?: ResumeRowType[];
};

export function createCustomBlock(
  options: CreateCustomBlockOptions = {}
): ResumeBlock {
  const rows =
    options.rows ??
    options.rowTypes?.map((rowType) => createCustomRow(rowType)) ??
    createProfessionalCustomBlockRows();

  return {
    id: createClientId('block'),
    type: 'standardBlock',
    rows,
  };
}

export function createTextOnlyCustomBlock(): ResumeBlock {
  return createCustomBlock({
    rowTypes: ['textRow'],
  });
}

export function createListOnlyCustomBlock(): ResumeBlock {
  return {
    id: createClientId('block'),
    type: 'listBlock',
    rows: [createCustomRow('bulletList')],
  };
}
