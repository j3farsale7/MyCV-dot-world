// src/app/page.tsx
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import AppShell from '@/components/AppShell/AppShell';
import EditableResumePage from '@/components/PageComponents/EditableResume/EditableResumePage';
import TemplateBrowser from '@/components/Templates/TemplateBrowser';
import { searchResumeTemplateSummaries } from '@/lib/templateSearch';
// Import the onboarding styles so the homepage looks exactly like the onboarding page
import styles from '@/app/onboarding/OnboardingPage.module.css'; 

type Props = {
  searchParams?: Promise<{
    template?: string;
  }>;
};

export default async function HomePage({ searchParams }: Props) {
  const session = await auth();
  const resolvedSearchParams = await searchParams;
  const templateKey = resolvedSearchParams?.template ?? null;

  // 1. Logged-in users go straight to their dashboard (or selected template)
  if (session?.user?.id) {
    if (templateKey) {
      redirect(`/templates/${templateKey}`);
    }
    redirect('/resumes');
  }

  // 2. If an unauthenticated user clicks "Start" on a template, load the guest editor
  if (templateKey) {
    return (
      <AppShell>
        <EditableResumePage templateKey={templateKey} />
      </AppShell>
    );
  }

  // 3. Unauthenticated users hitting '/' see the Template Browser directly (200 OK)
  // This is excellent for SEO. Google will index the root domain with this content.
  const result = await searchResumeTemplateSummaries({ limit: 10 });

  return (
    <AppShell>
      <main className={styles.page}>
        <TemplateBrowser
          initialTemplates={result.templates}
          initialTotal={result.total}
          linkMode="start"
          actionLabel="Start with this template"
          eyebrow="Welcome to Resume Builder"
          title="Start with a role-specific template"
          description="Find a resume example from someone in your field, then tweak it to make it your own."
        />
      </main>
    </AppShell>
  );
}