// src/components/PageComponents/EditableResume/Access/ResumeAccessPanel.tsx
'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Button from '@/components/CoreComponents/Button';
import { cx } from '@/components/CoreComponents/classNames';
import styles from '../EditableResumeControlPanel.module.css';
import {
  ME_ONLY_DESCRIPTION,
  PRIVATE_WARNING,
  getPublicShareWarning,
} from './accessHelpers';
import type { AccessMode, PublicShareChoice } from './accessTypes';

type Props = {
  accessMode: AccessMode;
  onAccessModeChange: (mode: AccessMode) => void;
  publicShareChoice: PublicShareChoice;
  onPublicShareChoiceChange: (choice: PublicShareChoice) => void;
  generatedFirstName: string;
  generatedLastName: string;
  phoneIdentifier: string;
  emailIdentifier: string;
  onGeneratedFirstNameChange: (value: string) => void;
  onGeneratedLastNameChange: (value: string) => void;
  onPhoneIdentifierChange: (value: string) => void;
  onEmailIdentifierChange: (value: string) => void;
  isAuthenticated: boolean;
  isPrivatePending: boolean;
  isPublicPending: boolean;
  isPrivateShareActive: boolean;
  isPublicShareActive: boolean;
  privateShareUrl: string;
  publicShareUrl: string;
  privateShareStatus: string;
  publicShareStatus: string;
  shareError: string | null;
  onMakeMeOnly: () => void;
  onEnablePrivateShare: () => void;
  onDisablePrivateShare: () => void;
  onPublishPublicResume: () => void;
  onUnpublishPublicResume: () => void;
  onCopyPrivateUrl: () => void;
  onCopyPublicUrl: () => void;
  whatsappVerified?: boolean;
  whatsappNumber?: string | null;
  isWhatsAppEnabled?: boolean;
  userEmail?: string | null;
};

export default function ResumeAccessPanel({
  accessMode,
  onAccessModeChange,
  publicShareChoice,
  onPublicShareChoiceChange,
  generatedFirstName,
  generatedLastName,
  phoneIdentifier,
  emailIdentifier,
  onGeneratedFirstNameChange,
  onGeneratedLastNameChange,
  onPhoneIdentifierChange,
  onEmailIdentifierChange,
  isAuthenticated,
  isPrivatePending,
  isPublicPending,
  isPrivateShareActive,
  isPublicShareActive,
  privateShareUrl,
  publicShareUrl,
  shareError,
  onMakeMeOnly,
  onEnablePrivateShare,
  onDisablePrivateShare,
  onPublishPublicResume,
  onUnpublishPublicResume,
  onCopyPrivateUrl,
  onCopyPublicUrl,
  whatsappVerified = false,
  whatsappNumber = null,
  isWhatsAppEnabled = true,
  userEmail = null,
}: Props) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const effectivePhoneIdentifier = whatsappVerified && whatsappNumber
    ? whatsappNumber
    : phoneIdentifier;

  const handlePhoneChoiceSelect = () => {
    onPublicShareChoiceChange('phone');
    if (whatsappVerified && whatsappNumber && phoneIdentifier !== whatsappNumber) {
      onPhoneIdentifierChange(whatsappNumber);
    }
  };

  const getButtonContent = () => {
    switch (accessMode) {
      case 'meOnly':
        return { icon: '🔒', label: 'Only me' };
      case 'privateLink':
        return { icon: '🔗', label: 'Private link' };
      case 'publicPresence':
        return { icon: '🌐', label: 'Public' };
    }
  };

  const { icon, label } = getButtonContent();

  return (
    <section className={styles.accessSection}>
      <div className={styles.shareDropdownWrapper}>
        <span className={styles.shareDropdownLabel}>Share Resume Builder?</span>
        <div className={styles.shareDropdown} ref={dropdownRef}>
          <button
            type="button"
            className={styles.shareButton}
            onClick={() => setIsDropdownOpen((prev) => !prev)}
            aria-expanded={isDropdownOpen}
          >
            <span className={styles.shareButtonContent}>
              <span aria-hidden="true">{icon}</span>
              <span>{label}</span>
            </span>
            <span className={cx(styles.dropdownArrow, isDropdownOpen && styles.dropdownArrowOpen)}>▼</span>
          </button>
          {isDropdownOpen && (
            <div className={styles.shareDropdownMenu}>
              <button
                type="button"
                className={cx(accessMode === 'meOnly' && styles.active)}
                onClick={() => {
                  onAccessModeChange('meOnly');
                  setIsDropdownOpen(false);
                }}
              >
                <span aria-hidden="true">🔒</span> Only me
              </button>
              <button
                type="button"
                className={cx(accessMode === 'privateLink' && styles.active)}
                onClick={() => {
                  onAccessModeChange('privateLink');
                  setIsDropdownOpen(false);
                }}
              >
                <span aria-hidden="true">🔗</span> Private link
              </button>
              <button
                type="button"
                className={cx(accessMode === 'publicPresence' && styles.active)}
                onClick={() => {
                  onAccessModeChange('publicPresence');
                  setIsDropdownOpen(false);
                }}
              >
                <span aria-hidden="true">🌐</span> Public
              </button>
            </div>
          )}
        </div>
      </div>

      {accessMode === 'meOnly' && (
        <div className={styles.accessModeBody}>
          <p className={styles.shareWarning}>{ME_ONLY_DESCRIPTION}</p>
          {(isPrivateShareActive || isPublicShareActive) && (
            <div className={styles.accessActions}>
              <Button
                type="button"
                variant="danger"
                onClick={onMakeMeOnly}
                disabled={!isAuthenticated || isPrivatePending || isPublicPending}
              >
                {isPrivatePending || isPublicPending
                  ? 'Updating...'
                  : 'Unpublish All'}
              </Button>
            </div>
          )}
        </div>
      )}

      {accessMode === 'privateLink' && (
        <div className={styles.accessModeBody}>
          <p className={styles.shareWarning}>{PRIVATE_WARNING}</p>
          {isPrivateShareActive && privateShareUrl && (
            <div className={styles.shareBox}>
              <span className={styles.shareLabel}>Private URL</span>
              <code className={styles.shareUrl}>{privateShareUrl}</code>
              <Button
                type="button"
                size="compact"
                className={styles.shareCopyButton}
                onClick={onCopyPrivateUrl}
              >
                Copy
              </Button>
            </div>
          )}
          <div className={styles.accessActions}>
            {isPrivateShareActive ? (
              <Button
                type="button"
                variant="danger"
                onClick={onDisablePrivateShare}
                disabled={!isAuthenticated || isPrivatePending}
              >
                {isPrivatePending ? 'Updating...' : 'Unpublish'}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={onEnablePrivateShare}
                disabled={!isAuthenticated || isPrivatePending}
              >
                {isPrivatePending ? 'Creating...' : 'Create Private Link'}
              </Button>
            )}
          </div>
        </div>
      )}

      {accessMode === 'publicPresence' && (
        <div className={styles.accessModeBody}>
          <p className={styles.shareWarning}>
            {getPublicShareWarning(publicShareChoice)}
          </p>
          <div className={styles.publicChoiceGrid}>
            <PublicChoice
              checked={publicShareChoice === 'generatedName'}
              label="First + Last + 4 Digits"
              onChange={() => onPublicShareChoiceChange('generatedName')}
              /* disabled={!isWhatsAppEnabled} */
            />
            {/* <PublicChoice
              checked={publicShareChoice === 'phone'}
              label="Feature DISABLED /Phone Number"
              onChange={handlePhoneChoiceSelect}
              disabled
            /> */}
            <PublicChoice
              checked={publicShareChoice === 'email'}
              label="Email address"
              onChange={() => onPublicShareChoiceChange('email')}
            />
          </div>

          {publicShareChoice === 'generatedName' && (
            <div>
            <div className={styles.publicInputGrid}>
              <label className={styles.shareField}>
                <span>First name</span>
                <input
                  value={generatedFirstName}
                  placeholder="First name"
                  onChange={(event) =>
                    onGeneratedFirstNameChange(event.target.value)
                  }
                />
              </label>
              <label className={styles.shareField}>
                <span>Last name</span>
                <input
                  value={generatedLastName}
                  placeholder="Last name"
                  onChange={(event) =>
                    onGeneratedLastNameChange(event.target.value)
                  }
                />
                
              </label>
             
            </div>
            <span className={styles.phoneLockedHint}>
               Sharing as: {generatedFirstName + "-" + generatedLastName + "-" + "xxxx"}
              </span> 
          </div> 
          )}
          

          {publicShareChoice === 'phone' && (
            <>
              {!whatsappVerified ? (
                <div className={styles.phoneVerificationGate}>
                  <div className={styles.phoneVerificationMessage}>
                    <span className={styles.phoneVerificationIcon} aria-hidden="true">
                      📱
                    </span>
                    <div>
                      <p className={styles.phoneVerificationTitle}>
                        You have to verify your number first
                      </p>
                      <p className={styles.phoneVerificationSubtitle}>
                        To share your resume using a phone number URL, verify
                        your WhatsApp number in Settings.
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    onClick={() => {
                      window.location.href = '/settings';
                    }}
                  >
                    Go to Settings
                  </Button>
                </div>
              ) : (
                <label className={styles.shareField}>
                  <span>
                    Phone number public URL{' '}
                    <span className={styles.phoneVerifiedBadge}>
                      ✓ Verified via WhatsApp
                    </span>
                  </span>
                  <input
                    value={effectivePhoneIdentifier}
                    placeholder="+1234567890"
                    readOnly
                    disabled
                    aria-readonly="true"
                    title="Use the number verified through WhatsApp. To change it, update your WhatsApp verification in Settings."
                  />
                  <span className={styles.phoneLockedHint}>
                    This number is locked to your verified WhatsApp account. To
                    use a different number, update your WhatsApp verification in{' '}
                    <Link href="/settings">Settings</Link>.
                  </span>
                </label>
              )}
            </>
          )}

          {publicShareChoice === 'email' && (
            <label className={styles.shareField}>
              <span>
                Email public URL{' '}
                <span className={styles.phoneVerifiedBadge}>
                  ✓ Verified Account Email
                </span>
              </span>
              <input
                value={"/"+ userEmail || ''}
                placeholder="name@example.com"
                readOnly
                disabled
                aria-readonly="true"
                title="Use your verified account email. To change it, update your account settings."
              />
              <span className={styles.phoneLockedHint}>
                Will be sharing as {userEmail}
              </span>
            </label>
          )}

          {isPublicShareActive && publicShareUrl && (
            <div className={styles.shareBox}>
              <span className={styles.shareLabel}>Public URL</span>
              <code className={styles.shareUrl}>{publicShareUrl}</code>
              <Button
                type="button"
                size="compact"
                className={styles.shareCopyButton}
                onClick={onCopyPublicUrl}
              >
                Copy
              </Button>
            </div>
          )}

          <div className={styles.accessActions}>
            {isPublicShareActive ? (
              <Button
                type="button"
                variant="danger"
                onClick={onUnpublishPublicResume}
                disabled={!isAuthenticated || isPublicPending}
              >
                {isPublicPending ? 'Updating...' : 'Unpublish'}
              </Button>
            ) : (
              <Button
                type="button"
                variant="success"
                onClick={onPublishPublicResume}
                disabled={
                  !isAuthenticated ||
                  isPublicPending ||
                  (publicShareChoice === 'phone' && !whatsappVerified)
                }
              >
                {isPublicPending ? 'Publishing...' : 'Publish Public'}
              </Button>
            )}
          </div>
        </div>
      )}

      {shareError && <p className={styles.toolbarError}>{shareError}</p>}
    </section>
  );
}

type PublicChoiceProps = {
  checked: boolean;
  label: string;
  onChange: () => void;
  disabled?: boolean;
};

function PublicChoice({ checked, label, onChange, disabled }: PublicChoiceProps) {
  return (
    <label className={styles.shareChoice}>
      <input
        type="radio"
        name="public-share-choice"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
      />
      <span>{label}</span>
    </label>
  );
}