import { notFound } from 'next/navigation';
import ViewOnlyResumePage from '@/components/PageComponents/ViewOnlyResumePage';
import AppShell from '@/components/AppShell/AppShell';
import { getPrivateResumeByToken } from '@/lib/resumes';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

type Props = {
  params: Promise<{ privateShareToken: string }>;
};

export const dynamic = 'force-dynamic';

export default async function PrivateResumePage({ params }: Props) {
  const { privateShareToken } = await params;
  const resume = await getPrivateResumeByToken(privateShareToken);
  if (!resume) {
    notFound();
  }

  return (
    <AppShell>
      <ViewOnlyResumePage resume={resume} />
    </AppShell>
  );
}