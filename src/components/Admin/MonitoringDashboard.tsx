// src/components/Admin/MonitoringDashboard.tsx
'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import styles from './MonitoringDashboard.module.css';

type Session = {
  sessionId: string;
  ip: string;
  country: string | null;
  userEmail: string | null;
  userId: string | null;
  userAgent: string;
  firstSeen: string;
  lastSeen: string;
  requestCount: number;
  paths: string[];
};

type RequestLog = {
  ip: string;
  method: string;
  path: string;
  statusCode: number;
  duration: number;
  timestamp: string;
  userEmail: string | null;
  userAgent: string;
};

const PAGE_SIZE = 100;

export default function MonitoringDashboard() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [logs, setLogs] = useState<RequestLog[]>([]);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [clearingLogs, setClearingLogs] = useState(false);
  const [selectedIp, setSelectedIp] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [fetchTrigger, setFetchTrigger] = useState(0);

  // Pagination state
  const [logSkip, setLogSkip] = useState(0);
  const [logHasMore, setLogHasMore] = useState(false);
  const [logTotal, setLogTotal] = useState(0);

  // Refs for infinite scroll
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const logPanelRef = useRef<HTMLDivElement | null>(null);

  // ── Event Handler: Select IP (Resets state synchronously in the event, not in an effect) ──
  const handleSelectIp = useCallback((ip: string | null) => {
    setSelectedIp(ip);
    setIsInitialLoading(true);
    setLogs([]);
    setLogSkip(0);
    setLogHasMore(false);
    setLogTotal(0);
  }, []);

  // ── Main fetch effect (Initial load, IP change, Refresh trigger) ──
  // Compliant: No synchronous setState calls in the effect body. All updates happen after `await`.
  useEffect(() => {
    let ignore = false;
    async function doFetch() {
      try {
        const params = new URLSearchParams();
        if (selectedIp) params.set('ip', selectedIp);
        params.set('skip', '0');
        params.set('limit', String(PAGE_SIZE));

        const res = await fetch(`/api/admin/monitoring?${params.toString()}`, {
          cache: 'no-store',
        });
        const data = await res.json();

        if (!ignore) {
          setSessions(data.sessions || []);
          const newLogs: RequestLog[] = data.logs || [];
          setLogs(newLogs);
          setLogSkip(newLogs.length);
          setLogHasMore(Boolean(data.hasMore));
          setLogTotal(data.total ?? 0);
          setIsInitialLoading(false);
        }
      } catch (error) {
        if (!ignore) {
          console.error('Failed to fetch monitoring data:', error);
          setIsInitialLoading(false);
        }
      }
    }

    doFetch();
    return () => {
      ignore = true;
    };
  }, [selectedIp, fetchTrigger]);

  // ── Auto-refresh sessions every 3s (does NOT reset log pagination) ──
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/admin/monitoring?skip=0&limit=0', {
          cache: 'no-store',
        });
        const data = await res.json();
        setSessions(data.sessions || []);
      } catch {
        // ignore
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [autoRefresh]);

  // ── Infinite scroll fetcher ──
  const fetchMoreLogs = useCallback(async () => {
    if (loadingMore || !logHasMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams();
      if (selectedIp) params.set('ip', selectedIp);
      params.set('skip', String(logSkip));
      params.set('limit', String(PAGE_SIZE));

      const res = await fetch(`/api/admin/monitoring?${params.toString()}`, {
        cache: 'no-store',
      });
      const data = await res.json();

      const newLogs: RequestLog[] = data.logs || [];
      setLogs((prev) => [...prev, ...newLogs]);
      setLogSkip((prev) => prev + newLogs.length);
      setLogHasMore(Boolean(data.hasMore));
      setLogTotal(data.total ?? 0);
    } catch (error) {
      console.error('Failed to fetch more logs:', error);
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, logHasMore, selectedIp, logSkip]);

  // ── Infinite scroll via IntersectionObserver ──
  // Compliant: setState is called inside the observer callback (external system subscription).
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !logHasMore || loadingMore || isInitialLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          fetchMoreLogs();
        }
      },
      { root: logPanelRef.current, rootMargin: '200px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [logHasMore, loadingMore, isInitialLoading, fetchMoreLogs]);

  // ── Clear logs handler ──
  const handleClearLogs = useCallback(async () => {
    const target = selectedIp ? `from ${selectedIp}` : 'ALL';
    if (!window.confirm(`Clear ${target} request logs? This cannot be undone.`)) {
      return;
    }
    setClearingLogs(true);
    try {
      const params = selectedIp ? `?ip=${encodeURIComponent(selectedIp)}` : '';
      const res = await fetch(`/api/admin/monitoring${params}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setLogs([]);
        setLogSkip(0);
        setLogHasMore(false);
        setLogTotal(0);
        setFetchTrigger((t) => t + 1);
      }
    } catch (error) {
      console.error('Failed to clear logs:', error);
    } finally {
      setClearingLogs(false);
    }
  }, [selectedIp]);

  // ── Manual refresh (resets logs to page 0) ──
  const handleRefresh = useCallback(() => {
    setIsInitialLoading(true);
    setLogs([]);
    setLogSkip(0);
    setFetchTrigger((t) => t + 1);
  }, []);

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    return date.toLocaleTimeString();
  };

  const getStatusColor = (code: number) => {
    if (code >= 200 && code < 300) return 'var(--success)';
    if (code >= 300 && code < 400) return 'var(--primary)';
    if (code >= 400 && code < 500) return 'var(--warning)';
    return 'var(--danger)';
  };

  if (isInitialLoading && logs.length === 0) return <p>Loading monitoring data...</p>;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Real-Time Monitoring</h2>
          <p className={styles.subtitle}>
            {sessions.length} active session{sessions.length !== 1 ? 's' : ''}{' '}
            • {logTotal} request log{logTotal !== 1 ? 's' : ''}
            {selectedIp && ` (filtered: ${selectedIp})`}
          </p>
        </div>
        <div className={styles.controls}>
          <label className={styles.toggle}>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            <span>Auto-refresh (3s)</span>
          </label>
          <button
            onClick={handleRefresh}
            className={styles.refreshBtn}
            disabled={isInitialLoading}
          >
            {isInitialLoading ? 'Refreshing…' : 'Refresh Now'}
          </button>
          <button
            onClick={handleClearLogs}
            className={styles.clearBtn}
            disabled={clearingLogs || logTotal === 0}
          >
            {clearingLogs ? 'Clearing…' : '🗑 Clear Logs'}
          </button>
        </div>
      </div>

      <div className={styles.grid}>
        {/* ── Active Sessions Panel ── */}
        <div className={styles.panel}>
          <h3 className={styles.panelTitle}>Active Sessions</h3>
          <div className={styles.sessionList}>
            {sessions.length === 0 && (
              <p className={styles.empty}>No active sessions</p>
            )}
            {sessions.map((session) => (
              <div
                key={session.sessionId}
                className={`${styles.sessionCard} ${
                  selectedIp === session.ip ? styles.selected : ''
                }`}
                onClick={() =>
                  handleSelectIp(selectedIp === session.ip ? null : session.ip)
                }
              >
                <div className={styles.sessionHeader}>
                  <div className={styles.sessionUser}>
                    {session.userEmail ? (
                      <>
                        <span className={styles.registeredBadge}>
                          Registered
                        </span>
                        <span className={styles.email}>
                          {session.userEmail}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className={styles.anonBadge}>Anonymous</span>
                        <span className={styles.ip}>{session.ip}</span>
                      </>
                    )}
                  </div>
                  <span className={styles.country}>
                    {session.country || 'Unknown'}
                  </span>
                </div>
                <div className={styles.sessionMeta}>
                  <span>IP: {session.ip}</span>
                  <span>Requests: {session.requestCount}</span>
                  <span>Active: {formatTime(session.lastSeen)}</span>
                </div>
                <div className={styles.sessionPaths}>
                  {session.paths.slice(0, 3).map((path, i) => (
                    <span key={i} className={styles.pathTag}>
                      {path}
                    </span>
                  ))}
                  {session.paths.length > 3 && (
                    <span className={styles.moreTag}>
                      +{session.paths.length - 3} more
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Request Logs Panel (infinite scroll) ── */}
        <div className={styles.panel} ref={logPanelRef}>
          <h3 className={styles.panelTitle}>
            Request Logs{' '}
            {selectedIp && `(${selectedIp})`}
            {selectedIp && (
              <button
                className={styles.clearFilterBtn}
                onClick={() => handleSelectIp(null)}
              >
                ✕ clear filter
              </button>
            )}
          </h3>
          <div className={styles.logList}>
            {logs.length === 0 && !loadingMore && (
              <p className={styles.empty}>No logs available</p>
            )}
            {logs.map((log, i) => (
              <div key={`${log.timestamp}-${i}`} className={styles.logRow}>
                <div className={styles.logMain}>
                  <span
                    className={styles.method}
                    style={{
                      background:
                        log.method === 'GET'
                          ? 'var(--primary)'
                          : 'var(--success)',
                    }}
                  >
                    {log.method}
                  </span>
                  <span className={styles.logPath}>{log.path}</span>
                  <span
                    className={styles.statusCode}
                    style={{ color: getStatusColor(log.statusCode) }}
                  >
                    {log.statusCode}
                  </span>
                  <span className={styles.duration}>{log.duration}ms</span>
                </div>
                <div className={styles.logMeta}>
                  <span className={styles.logIp}>{log.ip}</span>
                  {log.userEmail && (
                    <span className={styles.logEmail}>{log.userEmail}</span>
                  )}
                  <span className={styles.logTime}>
                    {formatTime(log.timestamp)}
                  </span>
                </div>
              </div>
            ))}

            {/* ── Infinite scroll sentinel ── */}
            {logHasMore && (
              <div ref={sentinelRef} className={styles.logSentinel}>
                {loadingMore ? (
                  <span className={styles.loadingMore}>
                    Loading more logs…
                  </span>
                ) : (
                  <span className={styles.loadingMore}>
                    Scroll for more
                  </span>
                )}
              </div>
            )}

            {/* ── End-of-list indicator ── */}
            {!logHasMore && logs.length > 0 && (
              <p className={styles.endOfLogs}>
                All {logs.length} logs loaded
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}