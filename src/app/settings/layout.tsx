import type { ReactNode } from 'react';
import { requireSession } from '@/lib/authGuards';

type Props = {
  children: ReactNode;
};

export default async function SettingsLayout({ children }: Props) {
  await requireSession('/settings');

  return children;
}
