import type {
  ResumeBlock,
  ResumeSection,
} from '@/components/ResumeData/resumeTypes';
import { createClientId } from '@/utils/createClientId';
import { createCustomBlock } from '../CustomSectionStructure/createCustomBlock';
import { customSectionAllowedRowTypes } from '../CustomSectionStructure/customSectionRowOrder';

type CreateCustomSectionOptions = {
  title?: string;
  description?: string;
  blocks?: ResumeBlock[];
};

export function createCustomSection(
  options: CreateCustomSectionOptions = {}
): ResumeSection {
  return {
    id: createClientId('section'),
    type: 'custom',
    title: options.title?.trim() || 'Custom Section',
    description:
      options.description ??
      '',
    visible: true,
    fixed: false,
    canHide: true,
    canDrag: true,
    canRemove: true,
    canAddBlocks: true,
    canAddRows: true,
    canSortBlocks: true,
    allowedRowTypes: customSectionAllowedRowTypes,

    blocks: options.blocks ?? [createCustomBlock()],
  };
}
