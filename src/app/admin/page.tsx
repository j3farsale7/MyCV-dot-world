// src/app/admin/page.tsx
/* import AdminShell from '@/components/Admin/AdminShell'; // Imported for type safety if needed, though layout handles it */
import InsightsDashboard from '@/components/Admin/InsightsDashboard';

export default async function AdminDashboardPage() {
  return (
    <div>
      <header className="pageHeader">
        <h1>Dashboard</h1>
        <p>Overview of system performance and user activity.</p>
      </header>
      <InsightsDashboard />
    </div>
  );
}