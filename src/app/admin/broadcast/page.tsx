// src/app/admin/broadcast/page.tsx
'use client';
import { useState, useEffect, useRef } from 'react';
import AdminShell from '@/components/Admin/AdminShell';
import styles from './BroadcastAdmin.module.css';

type Message = {
  _id: string;
  content: string;
  active: boolean;
  createdAt: string;
};

export default function AdminBroadcastPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newContent, setNewContent] = useState('');
  const [loading, setLoading] = useState(true);
  const mounted = useRef(true);

  const fetchMessages = async () => {
    try {
      const res = await fetch('/api/admin/broadcast');
      const data = await res.json();
      if (mounted.current) {
        setMessages(data.messages);
      }
    } finally {
      if (mounted.current) setLoading(false);
    }
  };

  useEffect(() => {
    mounted.current = true;
    fetchMessages();
    return () => { mounted.current = false; };
  }, []);

  const addMessage = async () => {
    await fetch('/api/admin/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: newContent }),
    });
    setNewContent('');
    fetchMessages();
  };

  const toggleActive = async (id: string, active: boolean) => {
    await fetch(`/api/admin/broadcast/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !active }),
    });
    fetchMessages();
  };

  const deleteMessage = async (id: string) => {
    await fetch(`/api/admin/broadcast/${id}`, { method: 'DELETE' });
    fetchMessages();
  };

  return (

      <div>
        <header style={{ marginBottom: 'var(--space-4)' }}>
          <h1 style={{ margin: 0, fontSize: 28, fontWeight: 800, color: 'var(--text-primary)' }}>
            Broadcast Messages
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--text-secondary)' }}>
            Add markdown messages shown to all users once per day.
          </p>
        </header>

        <div className={styles.newMessage}>
          <textarea
            className={styles.textarea}
            value={newContent}
            onChange={e => setNewContent(e.target.value)}
            placeholder="Write your broadcast message in Markdown..."
            rows={4}
          />
          <button onClick={addMessage} className={styles.primaryButton}>
            Add Message
          </button>
        </div>

        {loading ? <p>Loading...</p> : (
          <div className={styles.messageList}>
            {messages.map(msg => (
              <div key={msg._id} className={styles.messageCard}>
                <div className={styles.messageContent}>
                  <pre className={styles.mdPreview}>{msg.content}</pre>
                  <span className={`${styles.badge} ${msg.active ? styles.activeBadge : styles.inactiveBadge}`}>
                    {msg.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className={styles.actions}>
                  <button onClick={() => toggleActive(msg._id, msg.active)} className={styles.secondaryButton}>
                    {msg.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button onClick={() => deleteMessage(msg._id)} className={styles.dangerButton}>
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

  );
}