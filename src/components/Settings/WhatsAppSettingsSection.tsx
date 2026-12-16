// src/components/Settings/WhatsAppSettingsSection.tsx
'use client';

import { useState } from 'react';
import Button from '@/components/CoreComponents/Button';
import WhatsAppVerificationModal from './WhatsAppVerificationModal';
import styles from '@/app/settings/SettingsPage.module.css';

type WhatsAppStatus = {
  whatsappVerified: boolean;
  whatsappNumber: string | null;
  whatsappVerifiedAt: string | null;
};

type Props = {
  initialStatus: WhatsAppStatus;
  isEnabled?: boolean;
};

export default function WhatsAppSettingsSection({ initialStatus, isEnabled }: Props) {
  const [status, setStatus] = useState(initialStatus);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);

  if (isEnabled === false) {
    return (
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>WhatsApp Verification</h2>
        <p className={styles.sectionText}>
          WhatsApp verification is temporarily disabled for maintenance. Please use the generated name or email options for public sharing.
        </p>
      </div>
    );
  }

  const handleVerified = (number: string) => {
    setStatus({
      whatsappVerified: true,
      whatsappNumber: number,
      whatsappVerifiedAt: new Date().toISOString(),
    });
    setIsModalOpen(false);
  };

  const handleRemove = async () => {
    if (!window.confirm('Are you sure you want to remove your WhatsApp verification?')) return;
    setIsRemoving(true);
    try {
      const res = await fetch('/api/whatsapp/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clear' }),
      });
      if (res.ok) {
        setStatus({
          whatsappVerified: false,
          whatsappNumber: null,
          whatsappVerifiedAt: null,
        });
      } else {
        alert('Failed to remove verification. Please try again.');
      }
    } catch {
      alert('Network error. Please try again.');
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <>
      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>WhatsApp Verification</h2>
        {status.whatsappVerified ? (
          <>
            <p className={styles.sectionText}>
              Your WhatsApp number is verified. This adds a trust badge to your public profile.
            </p>
            <dl className={styles.detailsList} style={{ marginBottom: '12px' }}>
              <div className={styles.detailRow}>
                <dt>Number</dt>
                <dd>{status.whatsappNumber}</dd>
              </div>
            </dl>
            <Button
              variant="danger"
              size="compact"
              onClick={handleRemove}
              disabled={isRemoving}
            >
              {isRemoving ? 'Removing...' : 'Remove verification'}
            </Button>
          </>
        ) : (
          <>
            <p className={styles.sectionText}>
              Verify your WhatsApp number to receive important notifications and add a trust badge to your profile.
            </p>
            <Button
              variant="primary"
              size="compact"
              onClick={() => setIsModalOpen(true)}
            >
              Verify WhatsApp
            </Button>
          </>
        )}
      </div>
      {isModalOpen && (
        <WhatsAppVerificationModal
          onClose={() => setIsModalOpen(false)}
          onVerified={handleVerified}
        />
      )}
    </>
  );
}