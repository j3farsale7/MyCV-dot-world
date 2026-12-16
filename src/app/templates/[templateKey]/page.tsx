// ./app/templates/[templateKey]/page.tsx
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { auth } from '@/auth';
import { createCurrentUserResumeFromTemplateAction } from '@/app/actions/resumeActions';
import AppShell from '@/components/AppShell/AppShell';
import ViewOnlyResumePage from '@/components/PageComponents/ViewOnlyResumePage';
import { getActiveResumeTemplateByKey } from '@/lib/resumeTemplates';
import { getExperienceLabel } from '@/lib/templateFilters';
import PreviewDoubleClickWrapper from './PreviewDoubleClickWrapper';
import styles from './TemplatePreviewPage.module.css';

type Props = {
  params: Promise<{
    templateKey: string;
  }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { templateKey } = await params;
  const template = await getActiveResumeTemplateByKey(templateKey);

  if (!template) {
    return { title: 'Template not found', robots: { index: false, follow: false } };
  }

  return {
    title: `${template.title} Resume Template`,
    description: template.description,
    openGraph: { title: `${template.title} Resume Template`, description: template.description, type: 'website' },
    twitter: { card: 'summary', title: `${template.title} Resume Template`, description: template.description },
  };
}

export default async function TemplatePreviewPage({ params }: Props) {
  const session = await auth();
  const { templateKey } = await params;
  const template = await getActiveResumeTemplateByKey(templateKey);

  if (!template) {
    notFound();
  }

  async function createResumeFromTemplate(/* formData?: FormData */) {
    'use server';
    const result = await createCurrentUserResumeFromTemplateAction(templateKey);
    if (result.success && result.resume) {
      redirect(`/resumes/${result.resume.id}/edit`);
    }
    redirect(`/login?callbackUrl=/templates/${templateKey}`);
  }

  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.previewHeader}>
          <div className={styles.headerText}>
            <p className={styles.eyebrow}>Template preview</p>
            <h1 className={styles.title}>{template.title}</h1>
            <p className={styles.description}>{template.description}</p>
            <div className={styles.metaRow}>
              <span>{template.profession}</span>
              <span>{getExperienceLabel(template.experienceLevel)}</span>
              {template.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </div>

          <div className={styles.headerActions}>
            <Link href="/templates" className={styles.secondaryLink}>
              Back to templates
            </Link>

            {session?.user ? (
              <form action={createResumeFromTemplate}>
                <button type="submit" className={styles.primaryLink}>
                  Create saved resume
                </button>
              </form>
            ) : (
              <Link
                href={`/login?callbackUrl=/templates/${templateKey}`}
                className={styles.primaryLink}
              >
                Email sign-in to save
              </Link>
            )}
          </div>
        </section>

        <section className={styles.resumePreview}>
          {session?.user ? (
            <PreviewDoubleClickWrapper
              resume={template.resume}
              formAction={createResumeFromTemplate}
            />
          ) : (
            <ViewOnlyResumePage resume={template.resume} />
          )}
        </section>
      </main>
    </AppShell>
  );
}