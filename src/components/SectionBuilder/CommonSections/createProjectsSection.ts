import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export function createProjectsSection(): ResumeSection {
  return {
    id: 'projects',
    type: 'projects',
    title: 'Projects',
    visible: true,
    canHide: true,
    canDrag: true,
    canRemove: false,
    canAddBlocks: true,
    canAddRows: true,
    canSortBlocks: true,
    allowedRowTypes: ['titleDateRow', 'subtitleLocationRow', 'bulletList', 'linkRow', 'tagsRow', 'titleRow', 'dateRow'],
    blocks: [
      {
        id: 'project-taskflow-api',
        type: 'standardBlock',
        rows: [
          {
            id: 'project-taskflow-title-date',
            type: 'titleDateRow',
            title: 'TaskFlow API',
            titlePlaceholder: 'Project name',
            dateFrom: '2024-03',
            dateUntil: '2024-05',
            present: false,
            dateFromPlaceholder: 'Start date',
            dateUntilPlaceholder: 'End date',
          },
          {
            id: 'project-taskflow-tags',
            type: 'tagsRow',
            tags: ['Node.js', 'Express', 'PostgreSQL'],
          },
          {
            id: 'project-taskflow-bullets',
            type: 'bulletList',
            bullets: [
              { id: 'project-taskflow-bullet-1', text: 'Built a task management REST API supporting CRUD operations and user authentication' },
              { id: 'project-taskflow-bullet-2', text: 'Implemented optimized SQL queries and indexing, improving performance by 40%' },
              { id: 'project-taskflow-bullet-3', text: 'Designed scalable architecture for handling concurrent users' },
            ],
          },
          {
            id: 'project-taskflow-link',
            type: 'linkRow',
            label: 'GitHub',
            url: 'https://example.com/taskflow-api',
          },
        ],
      },
      {
        id: 'project-devtrack',
        type: 'standardBlock',
        rows: [
          {
            id: 'project-devtrack-title-date',
            type: 'titleDateRow',
            title: 'DevTrack',
            titlePlaceholder: 'Project name',
            dateFrom: '2023-10',
            dateUntil: '2023-12',
            present: false,
            dateFromPlaceholder: 'Start date',
            dateUntilPlaceholder: 'End date',
          },
          {
            id: 'project-devtrack-tags',
            type: 'tagsRow',
            tags: ['React', 'Node.js', 'MongoDB'],
          },
          {
            id: 'project-devtrack-bullets',
            type: 'bulletList',
            bullets: [
              { id: 'project-devtrack-bullet-1', text: 'Developed a developer productivity tracking tool with real-time analytics dashboard' },
              { id: 'project-devtrack-bullet-2', text: 'Integrated REST APIs and frontend UI, improving user engagement by 20%' },
              { id: 'project-devtrack-bullet-3', text: 'Implemented role-based access control for multi-user environments' },
            ],
          },
          {
            id: 'project-devtrack-link',
            type: 'linkRow',
            label: 'GitHub',
            url: 'https://example.com/devtrack',
          },
        ],
      },
    ],
  };
}