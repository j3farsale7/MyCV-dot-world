import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export function createIdentitySection(): ResumeSection {
  return {
    id: 'identity',
    type: 'identity',
    title: 'Identity',
    visible: true,
    fixed: true,
    canHide: false,
    canDrag: false,
    canRemove: false,
    canAddBlocks: false,
    canAddRows: false,
    canSortBlocks: false,
    blocks: [
      {
        id: 'identity-main-block',
        type: 'identityBlock',
        rows: [
          {
            id: 'identity-name',
            type: 'nameRow',
            prefix: 'Eng.',
            firstName: 'Alex',
            middleName: '',
            lastName: 'Morgan',
            showMiddleName: false,
          },
          {
            id: 'identity-age',
            type: 'ageRow',
            age: '',
            visible: false,
          },
          {
            id: 'identity-contact',
            type: 'contactRow',
            city: 'Miami',
            state: 'FL',
            country: 'USA',
            phone: '+12025550101',
            email: 'email@example.com',
            links: [
              {
                id: 'identity-link-linkedin',
                label: 'LinkedIn',
                url: 'linkedInURL',
              },
              {
                id: 'identity-link-github',
                label: 'GitHub',
                url: 'githubURL',
              },
            ],
          },
          {
            id: 'identity-photo',
            type: 'photoRow',
            src: null,
            size: 'mini',
          },
        ],
      },
    ],
  };
}