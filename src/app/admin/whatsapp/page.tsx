// src/app/admin/whatsapp/page.tsx
'use client';

import { useEffect, useState } from 'react';

type QrResponse = {
  state: 'disconnected' | 'connecting' | 'connected';
  phoneNumber: string | null;
  qrDataUrl: string | null;
  qrUpdatedAt: number;
};

export default function AdminWhatsAppPage() {
  const [data, setData] = useState<QrResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let ignore = false;

    async function fetchStatus() {
      try {
        const res = await fetch('/api/whatsapp/qr', { cache: 'no-store' });
        if (!res.ok) {
          if (!ignore) setError(`Server returned ${res.status}`);
          return;
        }
        const json = (await res.json()) as QrResponse;
        if (!ignore) {
          setData(json);
          setError(null);
          setLoading(false);
        }
      } catch (e) {
        if (!ignore) {
          setError(e instanceof Error ? e.message : 'Network error');
          setLoading(false);
        }
      }
    }

    fetchStatus();
    // Poll every 3s so the QR refreshes when it expires (~60s lifetime)
    const id = window.setInterval(fetchStatus, 3000);
    
    return () => {
      ignore = true;
      window.clearInterval(id);
    };
  }, []);

  const stateBadge = () => {
    if (!data) return null;
    const map = {
      connected: { label: 'Connected', color: '#34c759', bg: 'rgba(52,199,89,0.1)' },
      connecting: { label: 'Waiting for scan', color: '#ff9500', bg: 'rgba(255,149,0,0.1)' },
      disconnected: { label: 'Disconnected', color: '#ff3b30', bg: 'rgba(255,59,48,0.1)' },
    } as const;
    const cfg = map[data.state];
    return (
      <span
        style={{
          padding: '4px 10px',
          borderRadius: 999,
          fontSize: 12,
          fontWeight: 700,
          color: cfg.color,
          background: cfg.bg,
          border: `1px solid ${cfg.color}33`,
        }}
      >
        {cfg.label}
      </span>
    );
  };

  return (
    <div>
      <header style={{ marginBottom: 'var(--space-4)' }}>
        <h1
          style={{
            margin: '0 0 4px',
            fontSize: 28,
            fontWeight: 800,
            color: 'var(--text-primary)',
          }}
        >
          WhatsApp Service
        </h1>
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
          Pair the WhatsApp account that will send verification codes.
        </p>
      </header>

      <section
        style={{
          background: 'var(--bg-elevated)',
          borderRadius: 'var(--radius-lg)',
          border: '1px solid var(--border-default)',
          padding: 'var(--space-5)',
          maxWidth: 520,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 'var(--space-4)',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              Device pairing
            </h2>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: 13,
                color: 'var(--text-secondary)',
              }}
            >
              On your phone: WhatsApp → Linked devices → Link a device.
            </p>
          </div>
          {stateBadge()}
        </div>

        {loading && (
          <p style={{ color: 'var(--text-secondary)' }}>Loading service…</p>
        )}

        {error && (
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              background: 'rgba(255,59,48,0.08)',
              color: 'var(--danger)',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        {data?.state === 'connected' && (
          <div
            style={{
              padding: 16,
              borderRadius: 10,
              background: 'rgba(52,199,89,0.08)',
              border: '1px solid rgba(52,199,89,0.25)',
              textAlign: 'center',
            }}
          >
            <div style={{ fontSize: 32, marginBottom: 6 }}>✅</div>
            <p style={{ margin: 0, fontWeight: 600 }}>
              Connected as {data.phoneNumber ?? 'unknown number'}
            </p>
            <p
              style={{
                margin: '6px 0 0',
                fontSize: 12,
                color: 'var(--text-secondary)',
              }}
            >
              Verification codes can now be sent.
            </p>
          </div>
        )}

        {data && data.state !== 'connected' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              padding: 16,
              borderRadius: 10,
              background: 'var(--bg-tertiary)',
              border: '1px solid var(--border-default)',
            }}
          >
            {data.qrDataUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={data.qrDataUrl}
                  alt="WhatsApp pairing QR code"
                  width={280}
                  height={280}
                  style={{ borderRadius: 8, background: 'white', padding: 6 }}
                />
                <p
                  style={{
                    margin: 0,
                    fontSize: 12,
                    color: 'var(--text-tertiary)',
                  }}
                >
                  QR refreshes automatically. Scan within ~60 seconds.
                </p>
              </>
            ) : (
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                Generating QR code…
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                padding: '6px 14px',
                borderRadius: 999,
                border: '1px solid var(--border-default)',
                background: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
                cursor: 'pointer',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              Refresh now
            </button>
          </div>
        )}

        <details
          style={{
            marginTop: 'var(--space-4)',
            fontSize: 13,
            color: 'var(--text-secondary)',
          }}
        >
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
            If the QR won&apos;t scan / session was lost
          </summary>
          <p style={{ marginTop: 8, lineHeight: 1.5 }}>
            Delete the folder <code>data/whatsapp-auth/</code> and refresh
            this page — a fresh pairing will be generated.
          </p>
        </details>
      </section>
    </div>
  );
}