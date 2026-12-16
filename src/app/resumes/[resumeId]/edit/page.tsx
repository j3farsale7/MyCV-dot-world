import { notFound, redirect } from 'next/navigation';
import { auth } from '@/auth';
import AppShell from '@/components/AppShell/AppShell';
import EditableResumePage from '@/components/PageComponents/EditableResume/EditableResumePage';
import { getResumeForOwner } from '@/lib/resumes';

type Props = {
  params: Promise<{
    resumeId: string;
  }>;
};

export default async function EditSavedResumePage({ params }: Props) {
  const { resumeId } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect(
      `/login?callbackUrl=${encodeURIComponent(`/resumes/${resumeId}/edit`)}`
    );
  }

  const resume = await getResumeForOwner(session.user.id, resumeId);

  if (!resume) {
    notFound();
  }

  return (
    <AppShell>
      <EditableResumePage resumeId={resumeId} />
    </AppShell>
  );
}