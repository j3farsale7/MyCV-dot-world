import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export function createEducationSection(): ResumeSection {
  return {
    id: 'education',
    type: 'education',
    title: 'Education',
    visible: true,
    canHide: true,
    canDrag: true,
    canRemove: false,
    canAddBlocks: true,
    canAddRows: true,
    canSortBlocks: true,
    allowedRowTypes: ['titleDateRow', 'subtitleLocationRow', 'infoRow', 'bulletList', 'tagsRow', 'titleRow', 'dateRow', 'locationRow'],
    blocks: [
      {
        id: 'education-kfupm',
        type: 'standardBlock',
        rows: [
          {
            id: 'education-kfupm-title-date',
            type: 'titleDateRow',
            title: 'Phd in Computer and Electronics Systems',
            titlePlaceholder: 'Degree',
            dateFrom: '',
            dateUntil: '',
            present: false,
            dateFromPlaceholder: 'Start date',
            dateUntilPlaceholder: 'End date',
          },
          {
            id: 'education-kfupm-school-location',
            type: 'subtitleLocationRow',
            subtitle: 'Example Technical University',
            location: 'Riyadh, Saudi Arabia',
            subtitlePlaceholder: 'School',
            locationPlaceholder: 'City, Country',
          },
          {
            id: 'education-kfupm-gpa',
            type: 'infoRow',
            label: 'GPA',
            value: '',
          },
          {
            id: 'education-kfupm-faculty',
            type: 'infoRow',
            label: 'Faculty',
            value: '',
          },
          {
            id: 'education-kfupm-minor',
            type: 'infoRow',
            label: 'Minor',
            value: '',
          },
          {
            id: 'education-kfupm-bullets',
            type: 'bulletList',
            bullets: [
              { id: 'education-kfupm-bullet-1', text: '' },
            ],
          },
        ],
      },
      {
        id: 'education-fiu-masters',
        type: 'standardBlock',
        rows: [
          {
            id: 'education-fiu-masters-title-date',
            type: 'titleDateRow',
            title: 'Masters in Web Development',
            titlePlaceholder: 'Degree',
            dateFrom: '',
            dateUntil: '',
            present: false,
            dateFromPlaceholder: 'Start date',
            dateUntilPlaceholder: 'End date',
          },
          {
            id: 'education-fiu-masters-school-location',
            type: 'subtitleLocationRow',
            subtitle: 'Example State University',
            location: 'Miami, FL, USA',
            subtitlePlaceholder: 'School',
            locationPlaceholder: 'City, Country',
          },
          {
            id: 'education-fiu-masters-gpa',
            type: 'infoRow',
            label: 'GPA',
            value: '',
          },
          {
            id: 'education-fiu-masters-faculty',
            type: 'infoRow',
            label: 'Faculty',
            value: '',
          },
          {
            id: 'education-fiu-masters-minor',
            type: 'infoRow',
            label: 'Minor',
            value: '',
          },
          {
            id: 'education-fiu-masters-bullets',
            type: 'bulletList',
            bullets: [
              { id: 'education-fiu-masters-bullet-1', text: '' },
            ],
          },
        ],
      },
      {
        id: 'education-fiu-bachelor',
        type: 'standardBlock',
        rows: [
          {
            id: 'education-fiu-bachelor-title-date',
            type: 'titleDateRow',
            title: 'Bachelor of Science in Computer Science',
            titlePlaceholder: 'Degree',
            dateFrom: '2018-08',
            dateUntil: '2022-05',
            present: false,
            dateFromPlaceholder: 'Start date',
            dateUntilPlaceholder: 'End date',
          },
          {
            id: 'education-fiu-bachelor-school-location',
            type: 'subtitleLocationRow',
            subtitle: 'Example State University',
            location: 'Miami, FL, USA',
            subtitlePlaceholder: 'School',
            locationPlaceholder: 'City, Country',
          },
          {
            id: 'education-fiu-bachelor-gpa',
            type: 'infoRow',
            label: 'GPA',
            value: '',
          },
          {
            id: 'education-fiu-bachelor-faculty',
            type: 'infoRow',
            label: 'Faculty',
            value: '',
          },
          {
            id: 'education-fiu-bachelor-minor',
            type: 'infoRow',
            label: 'Minor',
            value: '',
          },
          {
            id: 'education-fiu-bachelor-bullets',
            type: 'bulletList',
            bullets: [
              { id: 'education-fiu-bachelor-bullet-1', text: '' },
            ],
          },
        ],
      },
    ],
  };
}