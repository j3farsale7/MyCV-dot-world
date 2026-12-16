// src/app/privacy/page.tsx
import AppShell from '@/components/AppShell/AppShell';
import MarkdownRenderer from '@/components/Content/MarkdownRenderer';
import { getSiteContent } from '@/lib/siteContent';

export const dynamic = 'force-dynamic';

export default async function PrivacyPage() {
  const content = await getSiteContent();
  return (
    <AppShell>
      <main style={{ maxWidth: '800px', margin: 'var(--space-8) auto', padding: '0 var(--space-4)' }}>
        <h1 style={{ fontSize: '36px', fontWeight: '800', marginBottom: 'var(--space-6)' }}>
          Privacy Policy
        </h1>
        <MarkdownRenderer content={content.privacyMarkdown} />
      </main>
    </AppShell>
  );
}