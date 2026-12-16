// src/app/admin/monitoring/page.tsx
import MonitoringDashboard from '@/components/Admin/MonitoringDashboard';

export default async function AdminMonitoringPage() {
  return (
    <div>
      <header style={{ marginBottom: 'var(--space-4)' }}>
        <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: 'var(--text-primary)' }}>
          Live Monitoring
        </h1>
        <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
          Real-time view of active users and request logs
        </p>
      </header>
      <MonitoringDashboard />
    </div>
  );
}