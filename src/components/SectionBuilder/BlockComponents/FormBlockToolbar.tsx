// src/components/SectionBuilder/BlockComponents/FormBlockToolbar.tsx
'use client';
import {
  Type,
  Calendar,
  MapPin,
  List,
  Globe,
  Info,
  Link2,
  AlignLeft,
  User,
  Hash,
  Phone,
  Image,
  Tag,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { ResumeRowType } from '@/components/ResumeData/resumeTypes';
import { AddButton } from '@/components/SectionBuilder/PrimaryComponents';
import styles from './FormBlock.module.css';

export type RowTypeOption = {
  type: ResumeRowType;
  label: string;
  icon: ReactNode;
};

export const defaultCustomRowOptions: RowTypeOption[] = [
  {
    type: 'titleRow',
    label: 'Title',
    icon: <Type size={14} />,
  },
  {
    type: 'dateRow',
    label: 'Date',
    icon: <Calendar size={14} />,
  },
  {
    type: 'locationRow',
    label: 'Location',
    icon: <MapPin size={14} />,
  },
  {
    type: 'bulletList',
    label: 'Bullets',
    icon: <List size={14} />,
  },
  {
    type: 'languageRow',
    label: 'Language',
    icon: <Globe size={14} />,
  },
  {
    type: 'infoRow',
    label: 'Info',
    icon: <Info size={14} />,
  },
  {
    type: 'linkRow',
    label: 'Link',
    icon: <Link2 size={14} />,
  },
  {
    type: 'textRow',
    label: 'Text',
    icon: <AlignLeft size={14} />,
  },
  {
    type: 'nameRow',
    label: 'Name',
    icon: <User size={14} />,
  },
  {
    type: 'ageRow',
    label: 'Age',
    icon: <Hash size={14} />,
  },
  {
    type: 'contactRow',
    label: 'Contact',
    icon: <Phone size={14} />,
  },
  {
    type: 'photoRow',
    label: 'Photo',
    icon: <Image size={14} />,
  },
  {
    type: 'tagsRow',
    label: 'Tags',
    icon: <Tag size={14} />,
  },
  {
    type: 'titleDateRow',
    label: 'Title + Date',
    icon: <Calendar size={14} />,
  },
  {
    type: 'subtitleLocationRow',
    label: 'Subtitle + Location',
    icon: <MapPin size={14} />,
  },
];

type Props = {
  options?: RowTypeOption[];
  onAddRow: (type: ResumeRowType) => void;
};

export default function FormBlockToolbar({
  options = defaultCustomRowOptions,
  onAddRow,
}: Props) {
  // Deduplicate so the same type never appears twice
  const uniqueOptions = Array.from(
    new Map(options.map((opt) => [opt.type, opt])).values()
  );

  return (
    <div className={styles.toolbar}>
      <p className={styles.toolbarTitle}>Add row to this block</p>
      <div className={styles.toolbarActions}>
        {uniqueOptions.map((option) => (
          <AddButton
            key={option.type}
            icon={option.icon}
            onClick={() => onAddRow(option.type)}
          >
            {option.label}
          </AddButton>
        ))}
      </div>
    </div>
  );
}