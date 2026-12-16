// src/app/settings/page.tsx
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import AppShell from '@/components/AppShell/AppShell';
import WhatsAppSettingsSection from '@/components/Settings/WhatsAppSettingsSection';
import { getWhatsAppStatusForUser } from '@/lib/whatsappVerification';
import styles from './SettingsPage.module.css';

const isWhatsAppEnabled = process.env.WHATSAPP_ENABLED !== 'false';

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user) {
    redirect('/login?callbackUrl=/settings');
  }

  const whatsappStatus = await getWhatsAppStatusForUser(session.user.id);
  
  return (
    <AppShell>
      <main className={styles.page}>
        <section className={styles.card}>
          <header className={styles.header}>
            <div>
              <p className={styles.eyebrow}>Account</p>
              <h1 className={styles.title}>
                Profile settings
              </h1>
              <p className={styles.description}>
                Manage your account, sign-in methods, and future resume profile
                settings.
              </p>
            </div>
          </header>
          
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              Current account
            </h2>
            <dl className={styles.detailsList}>
              <div className={styles.detailRow}>
                <dt>Email</dt>
                <dd>{session.user.email ?? 'No email available'}</dd>
              </div>
              <div className={styles.detailRow}>
                <dt>User ID</dt>
                <dd>{session.user.id}</dd>
              </div>
            </dl>
          </div>

          <WhatsAppSettingsSection
            initialStatus={whatsappStatus}
            isEnabled={isWhatsAppEnabled}
          />

          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>
              Sign-in methods
            </h2>
            <p className={styles.sectionText}>
              For now, only email verification is the first enabled method.
            </p>
            <ul className={styles.methodList}>
              <li data-enabled="true">Email verification</li>
              {/* <li>Google sign-in</li>
              <li>GitHub sign-in</li>
              <li>Facebook sign-in</li>
              <li data-enabled={whatsappStatus.whatsappVerified}>WhatsApp verification</li>
              <li>Telegram verification</li> */}
            </ul>
          </div>
          
          <div className={styles.actions}>
            <Link
              href="/"
              className={styles.actionLink}
            >
              Back to editor
            </Link>
          </div>
        </section>
      </main>
    </AppShell>
  );
}