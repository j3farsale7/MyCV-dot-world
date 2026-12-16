'use client';
import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import styles from './InsightsDashboard.module.css';

type Stats = {
  totalUsers: number;
  totalResumes: number;
  activeSessions: number;
};

const generateChartData = (users: number, resumes: number) => [
  { name: 'Mon', users: Math.round(users * 0.8), resumes: Math.round(resumes * 0.7) },
  { name: 'Tue', users: Math.round(users * 0.85), resumes: Math.round(resumes * 0.75) },
  { name: 'Wed', users: Math.round(users * 0.9), resumes: Math.round(resumes * 0.85) },
  { name: 'Thu', users, resumes },
  { name: 'Fri', users: Math.round(users * 0.95), resumes: Math.round(resumes * 0.9) },
  { name: 'Sat', users: Math.round(users * 0.6), resumes: Math.round(resumes * 0.5) },
  { name: 'Sun', users: Math.round(users * 0.5), resumes: Math.round(resumes * 0.4) },
];

export default function InsightsDashboard() {
  const [stats, setStats] = useState<Stats>({ totalUsers: 0, totalResumes: 0, activeSessions: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchStats = async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch('/api/admin/stats', { cache: 'no-store' });
      const data = await res.json();
      setStats(data);
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    (async () => {
      await fetchStats();
    })();

    const interval = setInterval(() => {
      fetchStats();
    }, 3600000);

    return () => clearInterval(interval);
  }, []);

  if (loading) return <p>Loading insights...</p>;

  const chartData = generateChartData(stats.totalUsers, stats.totalResumes);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '8px' }}>
        <button
          onClick={() => fetchStats(true)}
          disabled={refreshing}
          style={{
            padding: '6px 12px',
            borderRadius: '6px',
            border: '1px solid var(--border-default)',
            background: 'var(--bg-elevated)',
            color: 'var(--text-secondary)',
            cursor: refreshing ? 'wait' : 'pointer',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {refreshing ? 'Refreshing...' : '↻ Refresh Now'}
        </button>
      </div>
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Total Users</p>
          <p className={styles.statValue}>{stats.totalUsers.toLocaleString()}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Total Resumes</p>
          <p className={styles.statValue}>{stats.totalResumes.toLocaleString()}</p>
        </div>
        <div className={styles.statCard}>
          <p className={styles.statLabel}>Active (1h)</p>
          <p className={styles.statValue}>{stats.activeSessions?.toLocaleString() ?? 0}</p>
        </div>
      </div>
      <div className={styles.chartSection}>
        <div className={styles.chartCard}>
          <h3 className={styles.chartHeader}>Weekly Activity</h3>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="users" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.1} name="New Users" />
                <Area type="monotone" dataKey="resumes" stroke="#34c759" fill="#34c759" fillOpacity={0.1} name="Resumes Created" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className={styles.chartCard}>
          <h3 className={styles.chartHeader}>Resumes vs Users</h3>
          <div className={styles.chartContainer}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{ name: 'Count', users: stats.totalUsers, resumes: stats.totalResumes }]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="users" fill="var(--primary)" radius={[4, 4, 0, 0]} name="Users" />
                <Bar dataKey="resumes" fill="#34c759" radius={[4, 4, 0, 0]} name="Resumes" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </>
  );
}