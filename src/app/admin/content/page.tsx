// src/app/admin/content/page.tsx
import AdminContentManager from '@/components/Content/AdminContentManager';

export default async function AdminContentPage() {
  return (
    <div>
      <header style={{ marginBottom: 'var(--space-6)' }}>
        <h1 style={{ margin: '0 0 var(--space-1)', fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)' }}>
          Website Content
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '15px' }}>
          Manage public pages like Terms of Use and Donation options.
        </p>
      </header>
      <AdminContentManager />
    </div>
  );
}