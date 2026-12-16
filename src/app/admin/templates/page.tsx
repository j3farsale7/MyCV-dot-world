// src/app/admin/templates/page.tsx
import Link from 'next/link';
import { revalidatePath } from 'next/cache';
import { timingSafeEqual } from 'node:crypto';
import AppShell from '@/components/AppShell/AppShell';
import {
  getActiveResumeTemplateSummaries,
  seedResumeTemplatesFromLocal,
} from '@/lib/resumeTemplates';
import styles from './AdminTemplatesPage.module.css';

type SearchParams = {
  seeded?: string;
  error?: string;
};

type Props = {
  searchParams?: Promise<SearchParams>;
};

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return timingSafeEqual(bufA, bufB);
}

export default async function AdminTemplatesPage({ searchParams }: Props) {
  const resolvedSearchParams = await searchParams;
  const templates = await getActiveResumeTemplateSummaries();

  async function seedTemplates(formData: FormData) {
    'use server';
    const submittedSecret = String(formData.get('adminSecret') ?? '');
    const expectedSecret = process.env.TEMPLATE_ADMIN_SECRET;

    if (!expectedSecret || !timingSafeStringEqual(submittedSecret, expectedSecret)) {
      revalidatePath('/admin/templates');
      return;
    }

    await seedResumeTemplatesFromLocal();
    revalidatePath('/admin/templates');
    revalidatePath('/templates');
    revalidatePath('/onboarding');
  }

  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.card}>
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>Developer tools</p>
              <h1 className={styles.title}>Resume templates</h1>
              <p className={styles.description}>
                Seed or refresh MongoDB resume templates from the local template registry.
              </p>
            </div>
            <Link href="/templates" className={styles.linkButton}>
              View templates
            </Link>
          </header>

          <form className={styles.seedForm} action={seedTemplates}>
            <label className={styles.field}>
              <span>Template admin secret</span>
              <input
                name="adminSecret"
                type="password"
                placeholder="Enter TEMPLATE_ADMIN_SECRET"
                required
                autoComplete="off"
              />
            </label>
            <button type="submit" className={styles.primaryButton}>
              Seed / refresh templates
            </button>
          </form>

          {resolvedSearchParams?.error && (
            <p className={styles.errorText}>{resolvedSearchParams.error}</p>
          )}
          {resolvedSearchParams?.seeded && (
            <p className={styles.successText}>Templates refreshed.</p>
          )}

          <section className={styles.templateList}>
            <h2 className={styles.sectionTitle}>Active templates</h2>
            <div className={styles.table}>
              {templates.map((template) => (
                <article key={template.key} className={styles.templateRow}>
                  <div>
                    <h3>{template.title}</h3>
                    <p>
                      {template.profession} · {template.experienceLevel}
                    </p>
                  </div>
                  <code>{template.key}</code>
                </article>
              ))}
            </div>
          </section>
        </section>
      </main>
    </AppShell>
  );
}