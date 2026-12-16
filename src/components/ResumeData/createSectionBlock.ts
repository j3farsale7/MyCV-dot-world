import { createClientId } from '@/utils/createClientId';
import type {
  ResumeBlock,
  ResumeSection,
} from './resumeTypes';
import { createEmptyBullet } from './createEmptyRow';

export function createSectionBlock(section: ResumeSection): ResumeBlock {
  switch (section.type) {
    case 'summary':
      return createSummaryBlock();

    case 'skills':
      return createSkillsBlock();

    case 'workExperiences':
      return createWorkExperienceBlock();

    case 'projects':
      return createProjectBlock();

    case 'education':
      return createEducationBlock();

    case 'certifications':
      return createCertificationBlock();

    case 'additionalInformation':
      return createAdditionalInformationBlock();

    case 'custom':
      return createCustomBlock();

    case 'identity':
      return createIdentityBlock();

    case 'other':
    default:
      return createCustomBlock();
  }
}

function createSummaryBlock(): ResumeBlock {
  const blockId = createClientId('summary-block');

  return {
    id: blockId,
    type: 'textBlock',
    rows: [
      {
        id: createClientId('summary-text'),
        type: 'textRow',
        text: '',
        placeholder: 'Write your professional summary...',
      },
    ],
  };
}

function createSkillsBlock(): ResumeBlock {
  const blockId = createClientId('skills-block');

  return {
    id: blockId,
    type: 'listBlock',
    rows: [
      {
        id: createClientId('skills-row'),
        type: 'infoRow',
        label: '',
        value: '',
      },
    ],
  };
}

function createWorkExperienceBlock(): ResumeBlock {
  const blockId = createClientId('work-experience-block');

  return {
    id: blockId,
    type: 'standardBlock',
    rows: [
      {
        id: createClientId('work-experience-title'),
        type: 'titleRow',
        primary: '',
        secondary: '',
        primaryPlaceholder: 'Job title',
        secondaryPlaceholder: 'Company',
      },
      {
        id: createClientId('work-experience-location'),
        type: 'locationRow',
        city: '',
        state: '',
        country: '',
        remote: false,
        showRemoteToggle: true,
      },
      {
        id: createClientId('work-experience-date'),
        type: 'dateRow',
        from: '',
        until: '',
        present: false,
        fromPlaceholder: 'Start date',
        untilPlaceholder: 'End date',
        presentLabel: 'Present',
      },
      {
        id: createClientId('work-experience-bullets'),
        type: 'bulletList',
        bullets: [createEmptyBullet()],
      },
    ],
  };
}

function createProjectBlock(): ResumeBlock {
  const blockId = createClientId('project-block');

  return {
    id: blockId,
    type: 'standardBlock',
    rows: [
      {
        id: createClientId('project-title'),
        type: 'titleRow',
        primary: '',
        secondary: '',
        primaryPlaceholder: 'Project name',
        secondaryPlaceholder: 'Technologies',
      },
      {
        id: createClientId('project-date'),
        type: 'dateRow',
        from: '',
        until: '',
        present: false,
        fromPlaceholder: 'Start date',
        untilPlaceholder: 'End date',
        presentLabel: 'Present',
      },
      {
        id: createClientId('project-bullets'),
        type: 'bulletList',
        bullets: [createEmptyBullet()],
      },
      {
        id: createClientId('project-link'),
        type: 'linkRow',
        label: '',
        url: '',
      },
    ],
  };
}

function createEducationBlock(): ResumeBlock {
  const blockId = createClientId('education-block');

  return {
    id: blockId,
    type: 'standardBlock',
    rows: [
      {
        id: createClientId('education-title'),
        type: 'titleRow',
        primary: '',
        secondary: '',
        primaryPlaceholder: 'Degree',
        secondaryPlaceholder: 'School',
      },
      {
        id: createClientId('education-location'),
        type: 'locationRow',
        city: '',
        state: '',
        country: '',
        remote: false,
        showRemoteToggle: false,
      },
      {
        id: createClientId('education-date'),
        type: 'dateRow',
        from: '',
        until: '',
        present: false,
        fromPlaceholder: 'Start date',
        untilPlaceholder: 'End date',
        presentLabel: 'Present',
      },
    ],
  };
}

function createCertificationBlock(): ResumeBlock {
  const blockId = createClientId('certification-block');

  return {
    id: blockId,
    type: 'standardBlock',
    rows: [
      {
        id: createClientId('certification-title'),
        type: 'titleRow',
        primary: '',
        secondary: '',
        primaryPlaceholder: 'Certification name',
        secondaryPlaceholder: 'Issuer',
      },
      {
        id: createClientId('certification-year'),
        type: 'infoRow',
        label: 'Year',
        value: '',
      },
    ],
  };
}

function createAdditionalInformationBlock(): ResumeBlock {
  const blockId = createClientId('additional-information-block');

  return {
    id: blockId,
    type: 'listBlock',
    rows: [
      {
        id: createClientId('additional-information-row'),
        type: 'infoRow',
        label: '',
        value: '',
      },
    ],
  };
}

function createCustomBlock(): ResumeBlock {
  const blockId = createClientId('custom-block');

  return {
    id: blockId,
    type: 'standardBlock',
    rows: [],
  };
}

function createIdentityBlock(): ResumeBlock {
  const blockId = createClientId('identity-block');

  return {
    id: blockId,
    type: 'identityBlock',
    rows: [],
  };
}