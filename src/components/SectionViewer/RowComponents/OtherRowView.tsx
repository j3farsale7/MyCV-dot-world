import type { OtherRow } from '@/components/ResumeData/resumeTypes';

type Props = {
  row: OtherRow;
};

export default function OtherRowView({ row }: Props) {
  return (
    <div
      data-row-id={row.id}
      data-row-type={row.type}
      hidden
    />
  );
}