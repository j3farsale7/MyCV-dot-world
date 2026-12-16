import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

type CreateAdditionalInformationSectionOptions = {
  id?: string;
  title?: string;
  canRemove?: boolean;
};

export function createAdditionalInformationSection({
  id = 'additional-information',
  title = 'Additional Information',
  canRemove = false,
}: CreateAdditionalInformationSectionOptions = {}): ResumeSection {
  return {
    id,
    type: 'additionalInformation',
    title,
    visible: true,
    canHide: true,
    canDrag: true,
    canRemove,
    canAddBlocks: false,
    canAddRows: true,
    canSortBlocks: false,
    allowedRowTypes: ['languageRow', 'infoRow', 'linkRow', 'tagsRow'],
    blocks: [
      {
        id: `${id}-main-block`,
        type: 'listBlock',
        rows: [
          {
            id: `${id}-language-english`,
            type: 'languageRow',
            name: 'English',
            level: 'Fluent',
          },
          {
            id: `${id}-language-arabic`,
            type: 'languageRow',
            name: 'Arabic',
            level: 'Native',
          },
          {
            id: `${id}-language-german`,
            type: 'languageRow',
            name: 'German',
            level: 'A2',
          },
          {
            id: `${id}-tools`,
            type: 'infoRow',
            label: 'Tools',
            value: 'Postman, pgAdmin, VS Code',
          },
          {
            id: `${id}-interests`,
            type: 'infoRow',
            label: 'Interests',
            value:
              'Open-source contribution, backend system design, performance optimization',
          },
          {
            id: `${id}-keywords`,
            type: 'tagsRow',
            tags: ['Open Source', 'Backend', 'Performance'],
          },
        ],
      },
    ],
  };
}