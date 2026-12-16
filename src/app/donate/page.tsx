// src/app/donate/page.tsx
import Image from 'next/image';
import AppShell from '@/components/AppShell/AppShell';
import { getSiteContent } from '@/lib/siteContent';
import styles from './DonatePage.module.css';

export const dynamic = 'force-dynamic';

export default async function DonatePage() {
  const content = await getSiteContent();
  const activeCards = content.donateCards.filter(c => c.active);

  return (
    <AppShell>
      <main className={styles.page}>
        <header className={styles.header}>
          <h1 className={styles.title}>Support Resume Builder</h1>
          <p className={styles.description}>
            Your donations help us keep the platform free and improve features.
            Thank you for being part of our community! ❤️
          </p>
        </header>
        
        <div className={styles.grid}>
          {activeCards.map(card => (
            <div key={card.id} className={styles.card}>
              <h3 className={styles.cardTitle}>{card.title} <span className={styles.badge}>{card.network}</span></h3>
              {card.qrCodeUrl && (
                <div className={styles.qrContainer}>
                  <Image src={card.qrCodeUrl} alt={`${card.title} QR Code`} width={150} height={150} className={styles.qrCode} />
                </div>
              )}
              <div className={styles.addressBox}>
                <p className={styles.addressLabel}>Wallet Address:</p>
                <code className={styles.address}>{card.walletAddress}</code>
              </div>
              {card.description && <p className={styles.note}>{card.description}</p>}
            </div>
          ))}
        </div>

        {activeCards.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>No donation methods are currently available.</p>
        )}
      </main>
    </AppShell>
  );
}