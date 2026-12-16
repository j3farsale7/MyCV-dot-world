import Link from 'next/link';

export default function PrivateResumeNotFound() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '24px',
        background: 'rgba(0, 0, 0, 0.027)',
      }}
    >
      <section
        style={{
          width: 'min(100%, 520px)',
          padding: '24px',
          borderRadius: '14px',
          background: 'white',
          boxShadow:
            '0 0 0 1px rgba(0, 0, 0, 0.08), 0 18px 40px rgba(0, 0, 0, 0.12)',
        }}
      >
        <h1
          style={{
            margin: '0 0 8px',
            fontSize: '22px',
            lineHeight: 1.2,
          }}
        >
          Private resume not found
        </h1>

        <p
          style={{
            margin: '0 0 16px',
            color: 'rgba(0, 0, 0, 0.62)',
            fontSize: '14px',
            lineHeight: 1.45,
          }}
        >
          This private resume link may be incorrect, disabled, or no longer
          available.
        </p>

        <Link href="/">
          Go back home
        </Link>
      </section>
    </main>
  );
}