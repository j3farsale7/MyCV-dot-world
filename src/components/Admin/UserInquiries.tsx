'use client';
import { useEffect, useState } from 'react';
import styles from './UserInquiries.module.css';

type User = {
  id: string;
  email: string;
  emailVerifiedAt: string | null;
  createdAt: string;
};

type RateLog = {
  _id: string;
  key: string;
  timestamp: number;
  ip: string;
};

export default function UserInquiries() {
  const [activeTab, setActiveTab] = useState<'users' | 'logs'>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<RateLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/users').then(r => r.json()),
      fetch('/api/admin/rate-logs').then(r => r.json())
    ]).then(([userData, logData]) => {
      setUsers(userData.users || []);
      setLogs(logData.logs || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) return <p>Loading data...</p>;

  return (
    <div>
      <div className={styles.tabs}>
        <button
          className={`${styles.tabButton} ${activeTab === 'users' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('users')}
        >
          Registered Users
        </button>
        <button
          className={`${styles.tabButton} ${activeTab === 'logs' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('logs')}
        >
          Rate Limit Logs
        </button>
      </div>

      <div className={styles.tableContainer}>
        {activeTab === 'users' ? (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>User ID</th>
                <th>Email</th>
                <th>Status</th>
                <th>Registered</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td className={styles.idCell}>{user.id}</td>
                  <td>
                    <span className={styles.emailCell}>{user.email}</span>
                  </td>
                  <td>
                    {user.emailVerifiedAt ? (
                      <span className={`${styles.statusBadge} ${styles.statusOk}`}>Verified</span>
                    ) : (
                      <span className={`${styles.statusBadge} ${styles.statusWarn}`}>Unverified</span>
                    )}
                  </td>
                  <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>IP Address</th>
                <th>Target</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 && <tr><td colSpan={3}>No logs found.</td></tr>}
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className={styles.idCell}>{log.ip}</td>
                  <td>{log.key}</td>
                  <td>{new Date(log.timestamp).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}