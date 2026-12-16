import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export function createWorkExperienceSection(): ResumeSection {
  return {
    id: 'work-experiences',
    type: 'workExperiences',
    title: 'Work Experience',
    visible: true,
    canHide: true,
    canDrag: true,
    canRemove: false,
    canAddBlocks: true,
    canAddRows: true,
    canSortBlocks: true,
    allowedRowTypes: ['titleDateRow', 'subtitleLocationRow', 'bulletList', 'linkRow', 'tagsRow', 'titleRow', 'dateRow', 'locationRow'], // allow old types too
    blocks: [
      {
        id: 'work-novatech',
        type: 'standardBlock',
        rows: [
          {
            id: 'work-novatech-title-date',
            type: 'titleDateRow',
            title: 'Backend Developer',
            titlePlaceholder: 'Job title',
            dateFrom: '2024-01',
            dateUntil: '',
            present: true,
            dateFromPlaceholder: 'Start date',
            dateUntilPlaceholder: 'End date',
            presentLabel: 'Present',
          },
          {
            id: 'work-novatech-company-location',
            type: 'subtitleLocationRow',
            subtitle: 'NovaTech Solutions',
            location: 'Miami, FL',
            subtitlePlaceholder: 'Company',
            locationPlaceholder: 'City, State',
          },
          {
            id: 'work-novatech-bullets',
            type: 'bulletList',
            bullets: [
              {
                id: 'work-novatech-bullet-1',
                text: 'Designed and implemented RESTful APIs using Node.js and PostgreSQL, improving data retrieval speed by 35%',
              },
              {
                id: 'work-novatech-bullet-2',
                text: 'Optimized database queries and indexing strategies, reducing average response time from 450ms to 220ms',
              },
            ],
          },
          {
            id: 'work-novatech-tags',
            type: 'tagsRow',
            tags: ['Node.js', 'PostgreSQL', 'REST'],
          },
          {
            id: 'work-novatech-link',
            type: 'linkRow',
            label: 'Company website',
            url: '',
          },
        ],
      },
      {
        id: 'work-codebridge',
        type: 'standardBlock',
        rows: [
          {
            id: 'work-codebridge-title-date',
            type: 'titleDateRow',
            title: 'Junior Software Developer',
            titlePlaceholder: 'Job title',
            dateFrom: '2022-06',
            dateUntil: '2023-12',
            present: false,
            dateFromPlaceholder: 'Start date',
            dateUntilPlaceholder: 'End date',
          },
          {
            id: 'work-codebridge-company-location',
            type: 'subtitleLocationRow',
            subtitle: 'CodeBridge Labs',
            location: 'Remote',
            subtitlePlaceholder: 'Company',
            locationPlaceholder: 'City, State',
          },
          {
            id: 'work-codebridge-bullets',
            type: 'bulletList',
            bullets: [
              {
                id: 'work-codebridge-bullet-1',
                text: 'Developed backend services using Express.js and MongoDB, supporting over 10,000 monthly active users',
              },
              {
                id: 'work-codebridge-bullet-2',
                text: 'Built authentication and authorization systems using JWT, improving system security and access control',
              },
            ],
          },
          {
            id: 'work-codebridge-tags',
            type: 'tagsRow',
            tags: ['Express.js', 'MongoDB', 'JWT'],
          },
          {
            id: 'work-codebridge-link',
            type: 'linkRow',
            label: 'Company website',
            url: '',
          },
        ],
      },
    ],
  };
}