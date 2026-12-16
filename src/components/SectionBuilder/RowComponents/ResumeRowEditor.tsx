'use client';

import TagsRowEditor from './TagsRowEditor';
import type { ResumeRow } from '@/components/ResumeData/resumeTypes';
import AgeRowEditor from './AgeRowEditor';
import NameRowEditor from './NameRowEditor';
import ContactRowEditor from './ContactRowEditor';
import TitleRowEditor from './TitleRowEditor';
import DateRowEditor from './DateRowEditor';
import LocationRowEditor from './LocationRowEditor';
import BulletListEditor from './BulletListEditor';
import InfoRowEditor from './InfoRowEditor';
import LanguageRowEditor from './LanguageRowEditor';
import LinkRowEditor from './LinkRowEditor';
import TextRowEditor from './TextRowEditor';
import PhotoRowEditor from './PhotoRowEditor';
import OtherRowEditor from './OtherRowEditor';
import TitleDateRowEditor from './TitleDateRowEditor';
import SubtitleLocationRowEditor from './SubtitleLocationRowEditor';

type Props = {
  row: ResumeRow;
  onChange: (row: ResumeRow) => void;
  onRemove?: () => void;
};

export default function ResumeRowEditor({
  row,
  onChange,
  onRemove,
}: Props) {
  switch (row.type) {
    case 'nameRow':
      return (
        <NameRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'ageRow':
      return (
        <AgeRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'contactRow':
      return (
        <ContactRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'titleRow':
      return (
        <TitleRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'dateRow':
      return (
        <DateRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'locationRow':
      return (
        <LocationRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'bulletList':
      return (
        <BulletListEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'infoRow':
      return (
        <InfoRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'languageRow':
      return (
        <LanguageRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'linkRow':
      return (
        <LinkRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'textRow':
      return (
        <TextRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'photoRow':
      return (
        <PhotoRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      );

    case 'other':
      return (
        <OtherRowEditor
          row={row}
          onRemove={onRemove}
        />
      );
    
    case 'tagsRow':
      return (
        <TagsRowEditor
          row={row}
          onChange={onChange}
          onRemove={onRemove}
        />
      ); 
      
    case 'titleDateRow':
      return <TitleDateRowEditor row={row} onChange={onChange} onRemove={onRemove} />;
    case 'subtitleLocationRow':
      return <SubtitleLocationRowEditor row={row} onChange={onChange} onRemove={onRemove} />;  

    default:
      return null;
  }
}