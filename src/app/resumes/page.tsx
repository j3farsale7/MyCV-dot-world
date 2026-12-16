import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import {
  createCurrentUserBlankResumeAction,
  deleteCurrentUserResumeAction,
  duplicateCurrentUserResumeAction,
  renameCurrentUserResumeAction,
} from '@/app/actions/resumeActions';
import AppShell from '@/components/AppShell/AppShell';
import {
  ensureResumeForOwner,
  getResumeSummariesForOwner,
} from '@/lib/resumes';
import styles from './ResumesPage.module.css';

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

export default async function ResumesPage() {
  const session = await auth();

  if (!session?.user?.id) {
    return (
      <AppShell>
        <main className={styles.page}>
          <section className={styles.card}>
            <p className={styles.eyebrow}>Resumes</p>

            <h1 className={styles.title}>
              Sign in to manage resumes
            </h1>

            <p className={styles.description}>
              You can edit sample resumes as a guest, but creating and managing
              multiple saved resumes requires email sign-in.
            </p>

            <div className={styles.actions}>
              <Link
                href="/login?callbackUrl=/resumes"
                className={styles.primaryLink}
              >
                Email sign-in
              </Link>

              <Link
                href="/onboarding"
                className={styles.secondaryLink}
              >
                Try a sample
              </Link>
            </div>
          </section>
        </main>
      </AppShell>
    );
  }

  await ensureResumeForOwner(session.user.id);

  const resumes = await getResumeSummariesForOwner(session.user.id);

  async function createBlankResume(formData: FormData) {
    'use server';

    const title = String(formData.get('title') ?? '').trim();

    const result = await createCurrentUserBlankResumeAction(title);

    if (!result.success || !result.resume) {
      redirect('/resumes');
    }

    redirect(`/resumes/${result.resume.id}/edit`);
  }

  async function duplicateResume(formData: FormData) {
    'use server';

    const resumeId = String(formData.get('resumeId') ?? '');

    const result = await duplicateCurrentUserResumeAction(resumeId);

    if (!result.success || !result.resume) {
      redirect('/resumes');
    }

    redirect(`/resumes/${result.resume.id}/edit`);
  }

  async function renameResume(formData: FormData) {
    'use server';

    const resumeId = String(formData.get('resumeId') ?? '');
    const title = String(formData.get('title') ?? '');

    await renameCurrentUserResumeAction(resumeId, title);

    redirect('/resumes');
  }

  async function deleteResume(formData: FormData) {
    'use server';

    const resumeId = String(formData.get('resumeId') ?? '');

    await deleteCurrentUserResumeAction(resumeId);

    redirect('/resumes');
  }

  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.headerCard}>
          <div>
            <p className={styles.eyebrow}>Workspace</p>

            <h1 className={styles.title}>
              My resumes
            </h1>

            <p className={styles.description}>
              Create, edit, duplicate, and organize multiple resumes.
              <br/>
              You’ll find a premade resume designed by me, the developer of this website.
              <br/>
              Once you make your own, you can replace or delete it.
            </p>
            
            
          </div>

          <Link
            href="/templates"
            className={styles.highlightLink}
          >
            Create from template
          </Link>
        </section>

        <section className={styles.createCard}>
          <form
            action={createBlankResume}
            className={styles.createForm}
          >
            <label className={styles.field}>
              <span>New resume title</span>

              <input
                name="title"
                placeholder="Type a title for your new blank resume"
              />
            </label>

            <button
              type="submit"
              className={styles.primaryButton}
            >
              Create blank resume
            </button>
          </form>
        </section>

        <section
          className={styles.resumeGrid}
          aria-label="Saved resumes"
        >
          {resumes.map((resume) => (
            <article
              key={resume.id}
              className={styles.resumeCard}
            >
              <div className={styles.resumeCardHeader}>
                <div>
                  <h2 className={styles.resumeTitle}>
                    {resume.title || 'Untitled Resume'}
                  </h2>
                  {resume.isDefaultTemplate && (
                    <span className={styles.defaultBadge}>Default template</span>
                  )}

                  <p className={styles.resumeMeta}>
                    Updated {formatDate(resume.updatedAt)}
                  </p>
                </div>

                <div className={styles.statusBadges}>
                  {resume.publicShareEnabled && (
                    <span className={styles.publicBadge}>
                      Public Link
                    </span>
                  )}

                  {resume.privateShareEnabled && (
                    <span className={styles.privateBadge}>
                      Private Link
                    </span>
                  )}
                </div>
              </div>

              <form
                action={renameResume}
                className={styles.renameForm}
              >
                <input
                  type="hidden"
                  name="resumeId"
                  value={resume.id}
                />

                <input
                  name="title"
                  defaultValue={resume.title}
                  aria-label={`Rename ${resume.title || 'Untitled Resume'}`}
                />

                <button
                  type="submit"
                  className={styles.smallButton}
                >
                  Rename
                </button>
              </form>

              <div className={styles.resumeActions}>
                <Link
                  href={`/resumes/${resume.id}/edit`}
                  className={styles.primaryLink}
                >
                  Edit
                </Link>

                <form action={duplicateResume}>
                  <input
                    type="hidden"
                    name="resumeId"
                    value={resume.id}
                  />

                  <button
                    type="submit"
                    className={styles.secondaryButton}
                  >
                    Duplicate
                  </button>
                </form>

                <form action={deleteResume}>
                  <input
                    type="hidden"
                    name="resumeId"
                    value={resume.id}
                  />

                  <button
                    type="submit"
                    className={styles.dangerButton}
                  >
                    Delete
                  </button>
                </form>
              </div>
            </article>
          ))}
        </section>
      </main>
    </AppShell>
  );
}