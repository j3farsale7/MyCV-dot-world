// src/components/Content/AdminContentManager.tsx
'use client';

import { useState, useEffect } from 'react';
import type { DonateCard } from '@/lib/siteContent';
import styles from './AdminContentManager.module.css';
import Image from 'next/image';

const MAX_IMAGE_SIZE = 2 * 1024 * 1024; // 2 MB
const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export default function AdminContentManager() {
  const [terms, setTerms] = useState('# Terms of Use\nLoading...');
  const [privacy, setPrivacy] = useState('# Privacy Policy\nLoading...');
  const [cards, setCards] = useState<DonateCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<'terms' | 'privacy' | 'faq' | 'cards' | null>(null);
  const [faq, setFaq] = useState('# FAQ\nLoading...');
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/terms').then(r => r.json()),
      fetch('/api/admin/privacy').then(r => r.json()),
      fetch('/api/admin/faq').then(r => r.json()),
      fetch('/api/admin/donate').then(r => r.json()),
    ]).then(([termsData, privacyData, faqData, cardsData]) => {
      setTerms(termsData.termsMarkdown || '');
      setPrivacy(privacyData.privacyMarkdown || '');
      setFaq(faqData.faqMarkdown || '');
      setCards(cardsData.cards || []);
      setLoading(false);
    });
  }, []);

  const handleSaveTerms = async () => {
    setSaving('terms');
    await fetch('/api/admin/terms', { method: 'PUT', body: JSON.stringify({ termsMarkdown: terms }) });
    setSaving(null);
  };

  const handleSavePrivacy = async () => {
    setSaving('privacy');
    await fetch('/api/admin/privacy', { method: 'PUT', body: JSON.stringify({ privacyMarkdown: privacy }) });
    setSaving(null);
  };

  const handleSaveCards = async () => {
    setSaving('cards');
    await fetch('/api/admin/donate', { method: 'PUT', body: JSON.stringify({ cards }) });
    setSaving(null);
  };

  const handleSaveFaq = async () => {
    setSaving('faq');
    await fetch('/api/admin/faq', { method: 'PUT', body: JSON.stringify({ faqMarkdown: faq }) });
    setSaving(null);
  };

  const addCard = () => {
    setCards([...cards, {
      id: `card-${Date.now()}`,
      title: 'New Crypto',
      network: 'BTC',
      walletAddress: '',
      qrCodeUrl: '',
      active: true,
    }]);
  };

  const removeCard = (id: string) => {
    setCards(cards.filter(c => c.id !== id));
  };

  const updateCard = (id: string, field: keyof DonateCard, value: string) => {
    setCards(cards.map(c => c.id === id ? { ...c, [field]: value } : c));
  };

  const handleImageUpload = (cardId: string, file: File) => {
    setUploadError('');

    // Validate file type
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setUploadError(`Invalid file type: ${file.type}. Allowed: PNG, JPEG, GIF, WebP.`);
      return;
    }

    // Validate file size
    if (file.size > MAX_IMAGE_SIZE) {
      setUploadError(`File too large: ${(file.size / 1024 / 1024).toFixed(1)} MB.`);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      // Double-check the data URL prefix on the client side
      if (!result.startsWith('data:image/')) {
        setUploadError('Invalid image data.');
        return;
      }
      updateCard(cardId, 'qrCodeUrl', result);
    };
    reader.onerror = () => {
      setUploadError('Failed to read file.');
    };
    reader.readAsDataURL(file);
  };

  if (loading) return <p>Loading content...</p>;

  return (
    <div className={styles.container}>
      <div className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Terms of Use</h2>
        <textarea className={styles.textArea} value={terms} onChange={e => setTerms(e.target.value)} />
        <button className={`${styles.btn} ${styles.btnSuccess} mt-4`} onClick={handleSaveTerms} disabled={saving !== null}>
          {saving === 'terms' ? 'Saving...' : 'Save Terms'}
        </button>
      </div>

      <div className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Privacy Policy</h2>
        <textarea className={styles.textArea} value={privacy} onChange={e => setPrivacy(e.target.value)} />
        <button className={`${styles.btn} ${styles.btnSuccess} mt-4`} onClick={handleSavePrivacy} disabled={saving !== null}>
          {saving === 'privacy' ? 'Saving...' : 'Save Privacy Policy'}
        </button>
      </div>

      <div className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>FAQ</h2>
        <textarea className={styles.textArea} value={faq} onChange={e => setFaq(e.target.value)} />
        <button className={`${styles.btn} ${styles.btnSuccess} mt-4`} onClick={handleSaveFaq} disabled={saving !== null}>
          {saving === 'faq' ? 'Saving...' : 'Save FAQ'}
        </button>
      </div>

      <div className={styles.sectionCard}>
        <h2 className={styles.sectionTitle}>Donation Cards</h2>
        {uploadError && (
          <div style={{
            padding: '10px 14px',
            marginBottom: '12px',
            borderRadius: '8px',
            background: 'rgba(255, 59, 48, 0.08)',
            border: '1px solid rgba(255, 59, 48, 0.2)',
            color: 'var(--danger)',
            fontSize: '13px',
            fontWeight: 600,
          }}>
            {uploadError}
          </div>
        )}
        <div className={styles.cardList}>
          {cards.map(card => (
            <div key={card.id} className={styles.cardItem}>
              <input className={styles.cardInput} value={card.title} onChange={e => updateCard(card.id, 'title', e.target.value)} placeholder="Title" />
              <select className={styles.cardInput} value={card.network} onChange={e => updateCard(card.id, 'network', e.target.value)}>
                <option value="BTC">Bitcoin (BTC)</option>
                <option value="ETH">Ethereum (ETH)</option>
                <option value="USDT">USDT (BEP20)</option>
                <option value="BEP20">BEP20</option>
                <option value="SOL">Solana (SOL)</option>
              </select>
              <input className={styles.cardInput} value={card.walletAddress} onChange={e => updateCard(card.id, 'walletAddress', e.target.value)} placeholder="Wallet Address" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', flex: 1 }}>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    handleImageUpload(card.id, file);
                    // Reset input so the same file can be re-selected
                    e.target.value = '';
                  }}
                />
                {card.qrCodeUrl && (
                  <Image
                    src={card.qrCodeUrl}
                    alt="QR preview"
                    width={80}
                    height={80}
                    unoptimized
                    style={{ maxWidth: '80px', maxHeight: '80px', borderRadius: '4px', border: '1px solid var(--border-default)' }}
                  />
                )}
              </div>
              <button className={`${styles.btn} ${styles.btnDanger}`} onClick={() => removeCard(card.id)}>×</button>
            </div>
          ))}
        </div>
        <button className={styles.btn} onClick={addCard}>+ Add Card</button>
        <button className={`${styles.btn} ${styles.btnSuccess}`} onClick={handleSaveCards} disabled={saving !== null}>
          {saving === 'cards' ? 'Saving...' : 'Save Cards'}
        </button>
      </div>
    </div>
  );
}