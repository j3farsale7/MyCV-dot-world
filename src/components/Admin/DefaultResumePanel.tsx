// src/components/Admin/DefaultResumePanel.tsx
'use client';

import { useEffect, useState } from 'react';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import styles from './DefaultResumePanel.module.css';

type ResumeSummary = {
  id: string;
  title: string;
  updatedAt: string;
};

type Source = 'mongodb' | 'file' | 'builtin';

export default function DefaultResumePanel() {
  const [currentDefault, setCurrentDefault] = useState<ResumeDocument | null>(null);
  const [myResumes, setMyResumes] = useState<ResumeSummary[]>([]);
  const [jsonText, setJsonText] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [source, setSource] = useState<Source>('builtin');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch('/api/admin/default-resume', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/admin/my-resumes', { cache: 'no-store' }).then((r) => r.json()),
    ])
      .then(([defaultData, resumesData]) => {
        if (cancelled) return;
        setCurrentDefault(defaultData.resume ?? null);
        setSource(defaultData.source ?? 'builtin');
        setJsonText(JSON.stringify(defaultData.resume ?? {}, null, 2));
        setMyResumes(resumesData.resumes ?? []);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function showMessage(type: 'success' | 'error', text: string) {
    setMessage({ type, text });
    if (type === 'success') {
      window.setTimeout(() => setMessage(null), 4000);
    }
  }

  async function handleSetFromResume(resumeId: string) {
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/default-resume', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resumeId }),
      });
      const data = await res.json();
      if (data.success) {
        setCurrentDefault(data.resume);
        setJsonText(JSON.stringify(data.resume, null, 2));
        setSource('mongodb');
        showMessage('success', `Default resume updated to "${data.resume.title}".`);
      } else {
        showMessage('error', data.error || 'Failed to update default resume.');
      }
    } catch {
      showMessage('error', 'Network error. Please try again.');
    }
    setSaving(false);
  }

  async function handleSaveJson() {
    setSaving(true);
    setMessage(null);
    let parsed: ResumeDocument;
    try {
      parsed = JSON.parse(jsonText) as ResumeDocument;
    } catch {
      showMessage('error', 'Invalid JSON. Please fix syntax errors before saving.');
      setSaving(false);
      return;
    }
    try {
      const res = await fetch('/api/admin/default-resume', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resume: parsed }),
      });
      const data = await res.json();
      if (data.success) {
        setCurrentDefault(data.resume);
        setJsonText(JSON.stringify(data.resume, null, 2));
        setSource('mongodb');
        showMessage('success', 'Default resume JSON saved.');
      } else {
        showMessage('error', data.error || 'Failed to save JSON.');
      }
    } catch {
      showMessage('error', 'Network error. Please try again.');
    }
    setSaving(false);
  }

  async function handleReset() {
    if (!window.confirm('Reset to the built-in default resume? Your custom default will be removed from MongoDB.')) {
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch('/api/admin/default-resume', { method: 'DELETE' });
      const data = await res.json();
      if (data.success) {
        setCurrentDefault(data.resume);
        setJsonText(JSON.stringify(data.resume, null, 2));
        setSource(data.source);
        showMessage('success', 'Reset to built-in default resume.');
      } else {
        showMessage('error', 'Failed to reset.');
      }
    } catch {
      showMessage('error', 'Network error. Please try again.');
    }
    setSaving(false);
  }

  if (loading) {
    return <p style={{ color: 'var(--text-secondary)' }}>Loading default resume settings…</p>;
  }

  const sourceBadgeClass =
    source === 'mongodb'
      ? styles.badge
      : source === 'file'
        ? `${styles.badge} ${styles.badgeFile}`
        : `${styles.badge} ${styles.badgeBuiltin}`;

  const sourceLabel =
    source === 'mongodb'
      ? 'Custom (MongoDB)'
      : source === 'file'
        ? 'JSON File'
        : 'Built-in';

  return (
    <div className={styles.container}>
      {message && (
        <div className={message.type === 'success' ? styles.success : styles.error}>
          {message.text}
        </div>
      )}

      {/* Current Default */}
      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Current Default Resume</h3>
        <div className={styles.infoGrid}>
          <div className={styles.infoRow}>
            <span className={styles.label}>Title:</span>
            <span>{currentDefault?.title || 'Untitled'}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.label}>Sections:</span>
            <span>{currentDefault?.sections?.length ?? 0}</span>
          </div>
          <div className={styles.infoRow}>
            <span className={styles.label}>Source:</span>
            <span className={sourceBadgeClass}>{sourceLabel}</span>
          </div>
        </div>
        {source === 'mongodb' && (
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.dangerButton}
              onClick={handleReset}
              disabled={saving}
            >
              Reset to Built-in
            </button>
          </div>
        )}
      </section>

      {/* Set from My Resumes */}
      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Set from My Resumes</h3>
        <p className={styles.description}>
          Choose one of your saved resumes to use as the default template for all new accounts.
        </p>
        <div className={styles.resumeList}>
          {myResumes.map((r) => (
            <div key={r.id} className={styles.resumeRow}>
              <div className={styles.resumeRowInfo}>
                <span className={styles.resumeRowTitle}>{r.title || 'Untitled'}</span>
                <span className={styles.resumeRowMeta}>
                  Updated {new Date(r.updatedAt).toLocaleDateString()}
                </span>
              </div>
              <button
                type="button"
                className={styles.primaryButton}
                onClick={() => handleSetFromResume(r.id)}
                disabled={saving}
              >
                Set as Default
              </button>
            </div>
          ))}
          {myResumes.length === 0 && (
            <p className={styles.muted}>No resumes found. Create a resume first.</p>
          )}
        </div>
      </section>

      {/* Edit JSON */}
      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Edit JSON Directly</h3>
        <p className={styles.description}>
          Paste or edit the full default resume JSON. Invalid JSON will be rejected on save.
        </p>
        <textarea
          className={styles.textarea}
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          rows={20}
          spellCheck={false}
        />
        <div className={styles.actions}>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={handleSaveJson}
            disabled={saving}
          >
            {saving ? 'Saving…' : 'Save JSON'}
          </button>
        </div>
      </section>
    </div>
  );
}