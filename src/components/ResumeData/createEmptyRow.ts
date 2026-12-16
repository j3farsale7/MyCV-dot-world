import { createClientId } from '@/utils/createClientId';
import type {
  BulletItem,
  ResumeRow,
  ResumeRowType,
} from './resumeTypes';

export function createEmptyBullet(): BulletItem {
  return {
    id: createClientId('bullet'),
    text: '',
  };
}

export function createEmptyRow(type: ResumeRowType): ResumeRow {
  switch (type) {
    case 'nameRow':
      return {
        id: createClientId('name-row'),
        type: 'nameRow',
        prefix: '',
        firstName: '',
        middleName: '',
        lastName: '',
        showMiddleName: false,
      };

    case 'contactRow':
      return {
        id: createClientId('contact-row'),
        type: 'contactRow',
        city: '',
        state: '',
        country: '',
        phone: '',
        email: '',
        links: [],
      };

    case 'titleRow':
      return {
        id: createClientId('title-row'),
        type: 'titleRow',
        primary: '',
        secondary: '',
        primaryPlaceholder: 'Primary title',
        secondaryPlaceholder: 'Secondary title',
      };

    case 'dateRow':
      return {
        id: createClientId('date-row'),
        type: 'dateRow',
        from: '',
        until: '',
        present: false,
        fromPlaceholder: 'From',
        untilPlaceholder: 'Until',
        presentLabel: 'Present',
      };

    case 'locationRow':
      return {
        id: createClientId('location-row'),
        type: 'locationRow',
        city: '',
        state: '',
        country: '',
        remote: false,
        showRemoteToggle: false,
      };

    case 'bulletList':
      return {
        id: createClientId('bullet-list'),
        type: 'bulletList',
        bullets: [createEmptyBullet()],
      };

    case 'languageRow':
      return {
        id: createClientId('language-row'),
        type: 'languageRow',
        name: '',
        level: 'A1',
      };

    case 'infoRow':
      return {
        id: createClientId('info-row'),
        type: 'infoRow',
        label: '',
        value: '',
      };

    case 'linkRow':
      return {
        id: createClientId('link-row'),
        type: 'linkRow',
        label: '',
        url: '',
      };

    case 'textRow':
      return {
        id: createClientId('text-row'),
        type: 'textRow',
        text: '',
        placeholder: 'Write text...',
      };

    case 'photoRow':
      return {
        id: createClientId('photo-row'),
        type: 'photoRow',
        src: null,
        size: 'mini',
      };
    
    case 'ageRow':
      return {
        id: createClientId('age-row'),
        type: 'ageRow',
        age: '',
      };

    case 'other':
      return {
        id: createClientId('other-row'),
        type: 'other',
      };
      
    case 'tagsRow':
      return {
        id: createClientId('tags-row'),
        type: 'tagsRow',
        tags: [],
      };
    case 'titleDateRow':
      return {
        id: createClientId('title-date-row'),
        type: 'titleDateRow',
        title: '',
        titlePlaceholder: 'Job title',
        dateFrom: '',
        dateUntil: '',
        present: false,
        dateFromPlaceholder: 'Start date',
        dateUntilPlaceholder: 'End date',
        presentLabel: 'Present',
      };

    case 'titleDateRow':
      return {
        id: createClientId('title-date-row'),
        type: 'titleDateRow',
        title: '',
        titlePlaceholder: 'Job title',
        dateFrom: '',
        dateUntil: '',
        present: false,
        dateFromPlaceholder: 'Start date',
        dateUntilPlaceholder: 'End date',
        presentLabel: 'Present',
      };  

  case 'subtitleLocationRow':
    return {
      id: createClientId('subtitle-location-row'),
      type: 'subtitleLocationRow',
      subtitle: '',
      subtitlePlaceholder: 'Company / University',
      location: '',
      locationPlaceholder: 'City, Country',
    };
    default:
      return {
        id: createClientId('other-row'),
        type: 'other',
      };
  }
}