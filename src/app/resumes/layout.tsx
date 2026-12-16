import type { ReactNode } from 'react';
import { requireSession } from '@/lib/authGuards';

type Props = {
  children: ReactNode;
};

export default async function ResumesLayout({ children }: Props) {
  await requireSession('/resumes');

  return children;
}
