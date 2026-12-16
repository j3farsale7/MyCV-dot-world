'use client';

import { useEffect, useState } from 'react';
import styles from './SecurityPanel.module.css';
import type { AlertType } from '@/lib/alertEmail';

type AlertEntry = {
  _id: string;
  type: AlertType;
  identifier: string;
  message: string;
  timestamp: string;
  resolved: boolean;
};

type BlockEntry = {
  id: string;
  type: 'ip' | 'user' | 'email';
  value: string;
  reason: string;
  createdAt: string;
  isActive: boolean;
};

export default function SecurityPanel() {
  const [alerts, setAlerts] = useState<AlertEntry[]>([]);
  const [blocks, setBlocks] = useState<BlockEntry[]>([]);
  const [formType, setFormType] = useState<'ip' | 'user' | 'email'>('ip');
  const [formValue, setFormValue] = useState('');
  const [formReason, setFormReason] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchData = () => {
    Promise.all([
      fetch('/api/admin/alerts').then(r => r.json()),
      fetch('/api/admin/blocklist').then(r => r.json())
    ]).then(([alertData, blockData]) => {
      setAlerts(alertData.alerts || []);
      setBlocks(blockData.entries || []);
      setLoading(false);
    });
  };

  useEffect(() => { fetchData(); }, []);

  const handleBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/admin/blocklist', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: formType, value: formValue, reason: formReason })
    });
    setFormValue('');
    setFormReason('');
    fetchData();
  };

  const handleUnblock = async (id: string) => {
    await fetch(`/api/admin/blocklist?id=${id}`, { method: 'DELETE' });
    fetchData();
  };

  if (loading) return <p>Loading security data...</p>;

  return (
    <div className={styles.securityLayout}>
      <div className={styles.card}>
        <h3 className={styles.cardTitle}>📜 Recent Alerts</h3>
        <div className={styles.alertList}>
          {alerts.length === 0 && <p style={{ color: 'var(--text-secondary)', fontSize: 13 }}>No alerts yet.</p>}
          {alerts.map(a => (
            <div key={a._id} className={`${styles.alertItem} ${a.resolved ? styles.resolved : ''}`}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <strong>{a.type}</strong>
                <span style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{new Date(a.timestamp).toLocaleTimeString()}</span>
              </div>
              <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>{a.message}</p>
              <code style={{ fontSize: 11 }}>{a.identifier}</code>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.card}>
        <h3 className={styles.cardTitle}>🚫 Block Manager</h3>
        <form onSubmit={handleBlock} className={styles.blockForm}>
          <select value={formType} onChange={e => setFormType(e.target.value as 'ip' | 'user' | 'email')}>
            <option value="ip">IP Address</option>
            <option value="user">User ID</option>
            <option value="email">Email</option>
          </select>
          <input placeholder="Value (e.g., 192.168.1.1)" value={formValue} onChange={e => setFormValue(e.target.value)} required />
          <input placeholder="Reason" value={formReason} onChange={e => setFormReason(e.target.value)} required />
          <button type="submit" className={styles.btn}>Block</button>
        </form>

        <table className={styles.blockTable}>
          <thead>
            <tr><th>Type</th><th>Value</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {blocks.filter(b => b.isActive).map(b => (
              <tr key={b.id}>
                <td>{b.type}</td>
                <td><code>{b.value}</code></td>
                <td>{b.isActive ? '🔴 Active' : '🟢 Cleared'}</td>
                <td><button className={`${styles.btn} ${styles.btnDanger} ${styles.btnSmall}`} onClick={() => handleUnblock(b.id)}>Unblock</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}