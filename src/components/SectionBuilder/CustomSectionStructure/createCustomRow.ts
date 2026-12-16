import type {
  ResumeRow,
  ResumeRowType,
} from '@/components/ResumeData/resumeTypes';
import { createClientId } from '@/utils/createClientId';

export function createCustomRow(rowType: ResumeRowType): ResumeRow {
  switch (rowType) {
    case 'titleRow':
      return {
        id: createClientId('row'),
        type: 'titleRow',
        primary: '',
        secondary: '',
        primaryPlaceholder: 'Role, achievement, certificate, project...',
        secondaryPlaceholder: 'Organization, company, issuer...',
        visible: true,
      };

    case 'dateRow':
      return {
        id: createClientId('row'),
        type: 'dateRow',
        from: '',
        until: '',
        present: false,
        fromPlaceholder: 'Start date',
        untilPlaceholder: 'End date',
        presentLabel: 'Present',
        visible: true,
      };

    case 'locationRow':
      return {
        id: createClientId('row'),
        type: 'locationRow',
        city: '',
        state: '',
        country: '',
        remote: false,
        showRemoteToggle: true,
        visible: true,
      };

    case 'infoRow':
      return {
        id: createClientId('row'),
        type: 'infoRow',
        label: 'Label',
        value: '',
        visible: true,
      };

    case 'linkRow':
      return {
        id: createClientId('row'),
        type: 'linkRow',
        label: 'Link',
        url: '',
        visible: true,
      };

    case 'tagsRow':
      return {
        id: createClientId('row'),
        type: 'tagsRow',
        tags: [],
        visible: true,
      };

    case 'bulletList':
      return {
        id: createClientId('row'),
        type: 'bulletList',
        bullets: [
          {
            id: createClientId('bullet'),
            text: '',
          },
        ],
        visible: true,
      };

    case 'textRow':
      return {
        id: createClientId('row'),
        type: 'textRow',
        text: '',
        placeholder: 'Add details...',
        visible: true,
      };

    case 'languageRow':
      return {
        id: createClientId('row'),
        type: 'languageRow',
        name: '',
        level: 'Professional',
        visible: true,
      };

    case 'other':
      return {
        id: createClientId('row'),
        type: 'other',
        visible: true,
      };

    case 'nameRow':
      return {
        id: createClientId('row'),
        type: 'nameRow',
        prefix: '',
        firstName: '',
        middleName: '',
        lastName: '',
        showMiddleName: false,
        visible: true,
      };

    case 'ageRow':
      return {
        id: createClientId('row'),
        type: 'ageRow',
        age: '',
        visible: true,
      };

    case 'contactRow':
      return {
        id: createClientId('row'),
        type: 'contactRow',
        city: '',
        state: '',
        country: '',
        phone: '',
        email: '',
        links: [],
        visible: true,
      };

    case 'photoRow':
      return {
        id: createClientId('row'),
        type: 'photoRow',
        src: null,
        size: 'medium',
        visible: true,
      };

    default:
      return {
        id: createClientId('row'),
        type: 'other',
        visible: true,
      };
  }
}

export function createProfessionalCustomBlockRows() {
  return [
    createCustomRow('titleRow'),
    createCustomRow('dateRow'),
    createCustomRow('locationRow'),
    createCustomRow('tagsRow'),          // ← new
    createCustomRow('bulletList'),
  ];
}