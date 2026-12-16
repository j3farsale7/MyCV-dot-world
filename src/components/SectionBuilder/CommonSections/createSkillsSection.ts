import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import { createClientId } from '@/utils/createClientId';

export function createSkillsSection(): ResumeSection {
  return {
    id: createClientId('section'),
    type: 'skills',
    title: 'Skills',
    visible: true,
    fixed: false,
    canHide: true,
    canDrag: true,
    canRemove: true,
    canAddBlocks: false,
    canAddRows: true,
    canSortBlocks: false,
    allowedRowTypes: ['infoRow', 'languageRow', 'textRow', 'tagsRow', 'other'],
    blocks: [
      {
        id: createClientId('block'),
        type: 'standardBlock',
        rows: [
          {
            id: createClientId('row'),
            type: 'infoRow',
            label: 'Technical Skills',
            value: 'JavaScript, TypeScript, React, Next.js, Node.js',
            visible: true,
          },
          {
            id: createClientId('row'),
            type: 'infoRow',
            label: 'Tools',
            value: 'Git, GitHub, Docker, PostgreSQL, MongoDB',
            visible: true,
          },
          {
            id: createClientId('row'),
            type: 'infoRow',
            label: 'Soft Skills',
            value: 'Communication, problem solving, teamwork',
            visible: true,
          },
          {
            id: createClientId('row'),
            type: 'tagsRow',
            tags: ['JavaScript', 'React', 'Node.js', 'Docker'],
            visible: true,
          },
        ],
      },
    ],
  };
}