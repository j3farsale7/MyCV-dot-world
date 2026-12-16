// src/app/not-found.tsx
import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      textAlign: 'center',
      padding: '20px',
      background: 'var(--bg-primary, #f5f5f7)',
      color: 'var(--text-primary, #1d1d1f)',
    }}>
      <h1 style={{ fontSize: '72px', marginBottom: '16px', fontWeight: '800', lineHeight: 1 }}>
        404
      </h1>
      <p style={{ fontSize: '20px', marginBottom: '32px', color: 'var(--text-secondary, #6e6e73)', maxWidth: '400px' }}>
        The page you are looking for does not exist or has been moved.
      </p>
      <Link href="/" style={{
        padding: '14px 28px',
        backgroundColor: 'var(--primary, #0071e3)',
        color: 'white',
        textDecoration: 'none',
        borderRadius: '999px',
        fontSize: '16px',
        fontWeight: '600',
        boxShadow: '0 4px 12px rgba(0, 113, 227, 0.2)',
        transition: 'transform 0.15s ease',
      }}>
        Go back home
      </Link>
    </div>
  );
}