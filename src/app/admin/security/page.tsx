// src/app/admin/security/page.tsx
import SecurityPanel from '@/components/Admin/SecurityPanel';

export default async function AdminSecurityPage() {
  return (
    <div>
      <header style={{ marginBottom: 'var(--space-4)' }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: 'var(--text-primary)' }}>Security & Rate Limits</h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>Monitor alerts, manage blocks, and configure thresholds.</p>
      </header>
      <SecurityPanel />
    </div>
  );
}