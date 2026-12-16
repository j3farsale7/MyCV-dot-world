// src/app/admin/custom-links/page.tsx
import CustomLinksPanel from '@/components/Admin/CustomLinksPanel';

export default async function AdminCustomLinksPage() {
  return (
    <div>
      <header style={{ marginBottom: 'var(--space-4)' }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: 'var(--text-primary)' }}>Custom Links Manager</h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>Map custom slugs to specific resumes.</p>
      </header>
      <CustomLinksPanel />
    </div>
  );
}