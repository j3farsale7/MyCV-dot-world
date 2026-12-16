import AppShell from '@/components/AppShell/AppShell';
import TemplateBrowser from '@/components/Templates/TemplateBrowser';
import { searchResumeTemplateSummaries } from '@/lib/templateSearch';
import styles from './OnboardingPage.module.css';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const result = await searchResumeTemplateSummaries({
    limit: 10,
  });

  return (
    <AppShell>
      <main className={styles.page}>
        <TemplateBrowser
          initialTemplates={result.templates}
          initialTotal={result.total}
          linkMode="start"
          actionLabel="Start with this template"
          eyebrow="Onboarding"
          title="Start with a role-specific template"
          description="Find a resume example from someone in your field, then tweak it to make it your own."
        />
      </main>
    </AppShell>
  );
}