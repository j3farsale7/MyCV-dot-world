// src/components/Settings/WhatsAppVerificationModal.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import Button from '@/components/CoreComponents/Button';
import styles from './WhatsAppVerificationModal.module.css';

type Props = {
  onClose: () => void;
  onVerified: (phoneNumber: string) => void;
};

type Step = 'phone' | 'code' | 'success';

export default function WhatsAppVerificationModal({ onClose, onVerified }: Props) {
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const codeInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === 'phone' && phoneInputRef.current) {
      phoneInputRef.current.focus();
    } else if (step === 'code' && codeInputRef.current) {
      codeInputRef.current.focus();
    }
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [step, onClose]);

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch('/api/whatsapp/send-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send code.');
      }
      setStep('code');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      const res = await fetch('/api/whatsapp/verify-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid code.');
      }
      setStep('success');
      setTimeout(() => {
        onVerified(phone);
      }, 1500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className={styles.backdrop} onClick={handleBackdropClick} role="dialog" aria-modal="true">
      <div className={styles.modal}>
        <header className={styles.header}>
          <h2 className={styles.title}>
            {step === 'phone' && 'Verify WhatsApp'}
            {step === 'code' && 'Enter Verification Code'}
            {step === 'success' && 'Verification Successful'}
          </h2>
          <button className={styles.closeButton} onClick={onClose} aria-label="Close">×</button>
        </header>
        
        <div className={styles.body}>
          {step === 'phone' && (
            <form onSubmit={handleSendCode} className={styles.form}>
              <p className={styles.description}>
                Enter your phone number with the country code (e.g., +963XXXXXXXXX). We will send you a 6-digit verification code via WhatsApp.
              </p>
              <label className={styles.field}>
                <span>Phone Number</span>
                <input
                  ref={phoneInputRef}
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+963XXXXXXXXX"
                  required
                  disabled={isLoading}
                  autoComplete="tel"
                />
              </label>
              {error && <p className={styles.error}>{error}</p>}
              <Button type="submit" variant="primary" disabled={isLoading || !phone.trim()}>
                {isLoading ? 'Sending...' : 'Send Code'}
              </Button>
            </form>
          )}

          {step === 'code' && (
            <form onSubmit={handleVerifyCode} className={styles.form}>
              <p className={styles.description}>
                We sent a 6-digit code to <strong>{phone}</strong>. Enter it below to verify your account.
              </p>
              <label className={styles.field}>
                <span>Verification Code</span>
                <input
                  ref={codeInputRef}
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                  required
                  disabled={isLoading}
                  autoComplete="one-time-code"
                  className={styles.codeInput}
                />
              </label>
              {error && <p className={styles.error}>{error}</p>}
              <div className={styles.actions}>
                <button 
                  type="button" 
                  className={styles.secondaryButton} 
                  onClick={() => setStep('phone')} 
                  disabled={isLoading}
                >
                  Back
                </button>
                <Button type="submit" variant="primary" disabled={isLoading || code.length !== 6}>
                  {isLoading ? 'Verifying...' : 'Verify'}
                </Button>
              </div>
            </form>
          )}

          {step === 'success' && (
            <div className={styles.successState}>
              <div className={styles.successIcon}>✅</div>
              <p className={styles.successText}>Your WhatsApp number has been verified!</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}