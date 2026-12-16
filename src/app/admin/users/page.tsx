// src/app/admin/users/page.tsx
import UserInquiries from '@/components/Admin/UserInquiries';

export default async function AdminUsersPage() {
  return (
    <div>
      <header style={{ marginBottom: 'var(--space-6)' }}>
        <h1 style={{ margin: '0 0 var(--space-1)', fontSize: '28px', fontWeight: '800', color: 'var(--text-primary)' }}>
          Users & Logs
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '15px' }}>
          Manage registered users and view system logs.
        </p>
      </header>
      <UserInquiries />
    </div>
  );
}