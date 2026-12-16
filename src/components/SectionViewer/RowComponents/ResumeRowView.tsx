import type { ResumeRow } from '@/components/ResumeData/resumeTypes';
import TitleRowView from './TitleRowView';
import DateRowView from './DateRowView';
import LocationRowView from './LocationRowView';
import BulletListView from './BulletListView';
import InfoRowView from './InfoRowView';
import TextRowView from './TextRowView';
import NameRowView from './NameRowView';
import ContactRowView from './ContactRowView';
import LanguageRowView from './LanguageRowView';
import LinkRowView from './LinkRowView';
import PhotoRowView from './PhotoRowView';
import OtherRowView from './OtherRowView';
import AgeRowView from './AgeRowView';
import TagsRowView from './TagsRowView';
import TitleDateRowView from './TitleDateRowView';
import SubtitleLocationRowView from './SubtitleLocationRowView';


type Props = {
  row: ResumeRow;
};

export default function ResumeRowView({ row }: Props) {
  switch (row.type) {
    case 'nameRow':
      return <NameRowView row={row} />;

    case 'contactRow':
      return <ContactRowView row={row} />;

    case 'titleRow':
      return <TitleRowView row={row} />;

    case 'dateRow':
      return <DateRowView row={row} />;

    case 'locationRow':
      return <LocationRowView row={row} />;

    case 'bulletList':
      return <BulletListView row={row} />;

    case 'languageRow':
      return <LanguageRowView row={row} />;

    case 'infoRow':
      return <InfoRowView row={row} />;

    case 'linkRow':
      return <LinkRowView row={row} />;

    case 'textRow':
      return <TextRowView row={row} />;

    case 'ageRow':
      return <AgeRowView row={row} />;

    case 'photoRow':
      return <PhotoRowView row={row} />;

    case 'other':
      return <OtherRowView row={row} />;
    case 'tagsRow':
      return <TagsRowView row={row} />;
case 'titleDateRow': return <TitleDateRowView row={row} />;
case 'subtitleLocationRow': return <SubtitleLocationRowView row={row} />;
    default:
      return null;
  }
}