// src/app/admin/two-factor/page.tsx
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { isAdmin } from '@/lib/adminAuth';
import { getUserTotpStatus, setTotpSecret, getTotpSecret } from '@/lib/accountAuth';
import { generateTotpSecret, buildOtpAuthUrl } from '@/lib/adminTotp';
import { toDataURL } from 'qrcode';
import TwoFactorForm from './TwoFactorForm';
import Image from 'next/image';

export const dynamic = 'force-dynamic';

export default async function AdminTwoFactorPage() {
  const session = await auth();
  const isAdm = await isAdmin();

  if (!isAdm || !session?.user) {
    redirect('/');
  }

  const userId = session.user.id;
  const totpStatus = await getUserTotpStatus(userId);

  let qrDataUrl = '';
  let secret = '';
  let isEnrollment = false;

  if (!totpStatus.enrolled) {
    // Not enrolled - show enrollment flow
    isEnrollment = true;
    
    // Generate new secret if they don't have one, or use existing
    secret = totpStatus.hasSecret 
      ? (await getTotpSecret(userId)) || ''
      : generateTotpSecret();
    
    // Save the secret if it's new
    if (!totpStatus.hasSecret) {
      await setTotpSecret(userId, secret);
    }
    
    // Generate QR code
    const otpAuthUrl = buildOtpAuthUrl(secret, session.user.email || 'Admin', 'Resume Builder Admin');
    try {
      qrDataUrl = await toDataURL(otpAuthUrl, { width: 280, margin: 2 });
    } catch (e) {
      console.error('Failed to generate QR code', e);
    }
  }

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      padding: '24px',
      background: 'var(--bg-primary)',
    }}>
      <div style={{
        width: '100%',
        maxWidth: '480px',
        padding: '40px 32px',
        borderRadius: '18px',
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        boxShadow: 'var(--shadow-lg)',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: '48px', marginBottom: '12px', lineHeight: 1 }}>
          {isEnrollment ? '🔐' : '🔑'}
        </div>
        <h1 style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 700, color: 'var(--text-primary)' }}>
          {isEnrollment ? 'Set Up Two-Factor Authentication' : 'Admin Two-Factor Authentication'}
        </h1>
        
        {isEnrollment && qrDataUrl && (
          <div style={{ marginBottom: '24px', padding: '16px', background: 'var(--bg-tertiary)', borderRadius: '12px', border: '1px solid var(--border-default)' }}>
            <p style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, fontWeight: 600 }}>
              📱 Scan this QR code with your authenticator app:
            </p>
            <p style={{ margin: '0 0 16px', fontSize: '12px', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
              Use Google Authenticator, Authy, 1Password, or any TOTP app.
            </p>
            <Image src={qrDataUrl} alt="2FA QR Code" style={{ margin: '0 auto 12px', display: 'block', borderRadius: '8px', background: 'white', padding: '8px' }} />
            <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-tertiary)', wordBreak: 'break-all' }}>
              Or enter this secret manually: <code style={{ background: 'var(--bg-elevated)', padding: '2px 6px', borderRadius: '4px', fontWeight: 600, color: 'var(--text-primary)', fontSize: '12px' }}>{secret}</code>
            </p>
          </div>
        )}

        {!isEnrollment && (
          <p style={{ margin: '0 0 24px', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            Enter the 6-digit code from your authenticator app to access the admin panel.
          </p>
        )}

        {isEnrollment && (
          <p style={{ margin: '0 0 24px', fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            After scanning, enter the 6-digit code to complete setup.
          </p>
        )}

        <TwoFactorForm 
          adminEmail={session.user.email || ''} 
          isEnrollment={isEnrollment}
        />
      </div>
    </div>
  );
}