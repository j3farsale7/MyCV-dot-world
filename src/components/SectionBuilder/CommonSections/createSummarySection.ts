import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export function createSummarySection(): ResumeSection {
  return {
    id: 'summary',
    type: 'summary',
    title: 'Professional Summary',
    visible: true,
    canHide: true,
    canDrag: true,
    canRemove: true,
    canAddBlocks: false,
    canAddRows: false,
    canSortBlocks: false,
    allowedRowTypes: ['textRow'],
    blocks: [
      {
        id: 'summary-main-block',
        type: 'textBlock',
        rows: [
          {
            id: 'summary-text',
            type: 'textRow',
            text:
              'Backend developer with experience building RESTful APIs, optimizing databases, and containerizing applications. Strong background in Node.js, PostgreSQL, MongoDB, Docker, and full-stack collaboration.',
            placeholder: 'Write your professional summary...',
          },
        ],
      },
    ],
  };
}