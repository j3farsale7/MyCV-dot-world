import type { ResumeSection } from '@/components/ResumeData/resumeTypes';

export function createCertificationsSection(): ResumeSection {
  return {
    id: 'certifications',
    type: 'certifications',
    title: 'Certifications',
    visible: true,
    canHide: true,
    canDrag: true,
    canRemove: false,
    canAddBlocks: true,
    canAddRows: true,
    canSortBlocks: true,
    allowedRowTypes: ['titleDateRow', 'subtitleLocationRow', 'infoRow', 'linkRow', 'textRow', 'titleRow', 'dateRow'],
    blocks: [
      {
        id: 'certification-aws-cloud-practitioner',
        type: 'standardBlock',
        rows: [
          {
            id: 'certification-aws-title-date',
            type: 'titleDateRow',
            title: 'AWS Certified Cloud Practitioner',
            titlePlaceholder: 'Certification name',
            dateFrom: '2023',
            dateUntil: '',
            present: false,
            dateFromPlaceholder: 'Issue date',
          },
          {
            id: 'certification-aws-issuer',
            type: 'subtitleLocationRow',
            subtitle: 'Amazon',
            location: '',
            subtitlePlaceholder: 'Issuer',
            locationPlaceholder: '',
          },
          {
            id: 'certification-aws-credential',
            type: 'infoRow',
            label: 'Credential ID',
            value: '',
          },
          {
            id: 'certification-aws-verify',
            type: 'linkRow',
            label: 'Verify',
            url: '',
          },
          {
            id: 'certification-aws-summary',
            type: 'textRow',
            text: '',
            placeholder: 'Brief description',
          },
        ],
      },
      {
        id: 'certification-docker-essentials',
        type: 'standardBlock',
        rows: [
          {
            id: 'certification-docker-title-date',
            type: 'titleDateRow',
            title: 'Docker Essentials',
            titlePlaceholder: 'Certification name',
            dateFrom: '2022',
            dateUntil: '',
            present: false,
            dateFromPlaceholder: 'Issue date',
          },
          {
            id: 'certification-docker-issuer',
            type: 'subtitleLocationRow',
            subtitle: 'IBM',
            location: '',
            subtitlePlaceholder: 'Issuer',
            locationPlaceholder: '',
          },
          {
            id: 'certification-docker-credential',
            type: 'infoRow',
            label: 'Credential ID',
            value: '',
          },
          {
            id: 'certification-docker-verify',
            type: 'linkRow',
            label: 'Verify',
            url: '',
          },
          {
            id: 'certification-docker-summary',
            type: 'textRow',
            text: '',
            placeholder: 'Brief description',
          },
        ],
      },
    ],
  };
}