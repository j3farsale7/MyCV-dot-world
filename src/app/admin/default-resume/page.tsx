// src/app/admin/default-resume/page.tsx
import DefaultResumePanel from '@/components/Admin/DefaultResumePanel';

export default async function AdminDefaultResumePage() {
  return (
    <div>
      <header style={{ marginBottom: 'var(--space-4)' }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: 'var(--text-primary)' }}>
          Default Resume Template
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
          Manage the resume template that new users receive when they create an account.
        </p>
      </header>
      <DefaultResumePanel />
    </div>
  );
}