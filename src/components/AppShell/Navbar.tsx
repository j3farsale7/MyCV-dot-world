'use client';
import Link from 'next/link';
import { useState, useEffect, useRef } from 'react';
import ThemeToggle from './ThemeToggle';
import LogoutButton from '@/components/Auth/LogoutButton';
import { useNavbarConfig } from '@/contexts/NavbarContext';
import styles from './Navbar.module.css';
import BrandSlot from './BrandSlot';


type Props = {
  userEmail?: string | null;
};

export default function Navbar({ userEmail }: Props) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

const {
  mode,
  syncStatus,
  onSave,
  onDownloadPdf,
  onDownloadDocx,
  /* onDownloadJpeg, */
  onToggleSidebar,
} = useNavbarConfig();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as HTMLElement;

      // Close mobile menu if clicking outside the rightArea container
      if (isMenuOpen && menuRef.current && !menuRef.current.contains(target)) {
        setIsMenuOpen(false);
      }

      // Close download dropdown if clicking outside
      if (isDropdownOpen && !target.closest(`.${styles.downloadDropdown}`)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isDropdownOpen, isMenuOpen]);


  const renderMiddle = () => {
    if (mode === 'default') return null;

    const menuClass = `${styles.downloadDropdown} ${isDropdownOpen ? styles.isOpen : ''}`;
    const downloadButtonClass = `${styles.downloadButton} ${isDropdownOpen ? styles.downloadButtonOpen : ''}`;

    if (mode === 'view-only') {
      return (
        <button
          className={styles.centerButton}
          onClick={onDownloadPdf}
          style={{ fontWeight: 700 }}
        >
          Download PDF
        </button>
      );
    }

    if (mode === 'edit-auth' || mode === 'edit-guest') {
      const showSave = mode === 'edit-auth';
      

      // Determine button state based on sync status
      /* const getSaveButtonContent = () => {
        switch (syncStatus) {
          case 'saving': return { icon: '⏳', label: 'Syncing...', disabled: true };
          case 'saved': return { icon: '✅', label: 'Synced', disabled: true };
          case 'offline': return { icon: '⚠️', label: 'Offline (Saved locally)', disabled: false };
          case 'error': return { icon: '❌', label: 'Sync failed (Click to retry)', disabled: false };
          default: return { icon: '💾', label: 'Save', disabled: false };
        }
      }; */



      
      return (
        <div className={styles.centerActions}>
          <button
            className={`${styles.centerButton} ${styles.controlsAttention}`}
            onClick={onToggleSidebar}
            aria-label="Controls"
            title="Controls"
          >
            Controls
          </button>
          {showSave && (
            <button
              className={`${styles.centerButton} ${syncStatus === 'synced' ? styles.saveSuccess : ''}`}
              onClick={onSave}
              aria-label={
                syncStatus === 'synced' ? 'Saved' : 
                syncStatus === 'saving' ? 'Saving...' : 
                syncStatus === 'offline' ? 'Offline - Saved locally' : 
                syncStatus === 'error' ? 'Save failed' : 'Save'
              }
              title={
                syncStatus === 'synced' ? 'Saved to cloud' : 
                syncStatus === 'saving' ? 'Saving to cloud...' : 
                syncStatus === 'offline' ? 'Offline - Changes saved locally' : 
                syncStatus === 'error' ? 'Connection error - Saved locally' : 'Save'
              }
              disabled={syncStatus === 'saving'}
              style={syncStatus === 'offline' || syncStatus === 'error' ? { filter: 'grayscale(0.5)' } : undefined}
            >
              {syncStatus === 'synced' && '✅'}
              {syncStatus === 'saving' && '⏳'}
              {syncStatus === 'offline' && '⚠️'}
              {syncStatus === 'error' && '⚠️'}
              {(syncStatus === 'idle' || !syncStatus) && '💾'}
            </button>
          )}
          <div className={menuClass}>
            <button
              className={downloadButtonClass}
              aria-label="Download"
              aria-expanded={isDropdownOpen}
              onClick={() => setIsDropdownOpen((prev) => !prev)}
            >
              Download <span className={styles.dropdownArrow}>▼</span>
            </button>
            <div className={styles.dropdownMenu}>
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  onDownloadPdf?.();
                }}
              >
                PDF
              </button>
              <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  onDownloadDocx?.();
                }}
              >
                DOCX
              </button>
{/*               <button
                onClick={() => {
                  setIsDropdownOpen(false);
                  onDownloadJpeg?.();
                }}
              >
                JPEG
              </button> */}
            </div>
          </div>
        </div>
      );
    }

    return null;
  };

  const primaryLinks = [
    { href: '/donate', label: 'Support' },
    { href: '/resumes', label: 'My Resumes' },
    { href: '/templates', label: 'Templates' },
  ];

  const authenticatedLinks = [
    ...primaryLinks,
    { href: '/settings', label: 'Settings' },
  ];

  const desktopLinks = userEmail ? authenticatedLinks : primaryLinks;
  const mobileLinks = userEmail ? authenticatedLinks : primaryLinks;

  return (
    <header className={`${styles.navbar} navbar`}>
      <div className={styles.leftArea} style={{"zoom":1.14,}}>
        <BrandSlot />
      </div>

      <div className={styles.centerArea}>{renderMiddle()}</div>

      <div className={styles.rightArea} ref={menuRef}>
        <nav className={styles.navLinks}>
          {desktopLinks.map((item) => (
            <Link key={item.href} href={item.href} className={styles.navLink}>
              {item.label}
            </Link>
          ))}
          <ThemeToggle />
          <Link href="/terms" className={styles.iconButton} aria-label="Terms of Use" title="Terms of Use">
            ©️
          </Link>
          <Link href="/privacy" className={styles.iconButton} aria-label="Privacy Policy" title="Privacy Policy">
            ℹ️
          </Link>
          {userEmail ? (
            <>
              <span className={styles.userEmail}>{userEmail}</span>
              <LogoutButton className={styles.navButton} />
            </>
          ) : (
            <>
              <Link href="/signup" className={styles.navLink}>
                Sign up
              </Link>
              <Link
                href="/login?callbackUrl=/resumes"
                className={styles.navLink}
              >
                Log in
              </Link>
            </>
          )}
        </nav>

        {(mode === 'edit-auth' || mode === 'edit-guest') && (
          <button
            type="button"
            className={`${styles.centerButton} ${styles.controlsAttention} ${styles.mobileOnly}`}
            onClick={onToggleSidebar}
            aria-label="Controls"
            title="Controls"
          >
            Controls
          </button>
        )}
        <button
          className={`${styles.hamburger} ${isMenuOpen ? styles.hamburgerOpen : ''}`}
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label="Menu"
          aria-expanded={isMenuOpen}
        >
          ☰
        </button>

        {isMenuOpen && (
          <div className={`${styles.mobileMenu} ${styles.mobileMenuOpen}`}>
            {mobileLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={styles.navLink}
                onClick={() => setIsMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            {/* ── Center actions (Controls / Save / Download) ──
                Hidden by default. Shown only at ≤480px via CSS, where
                the top centerArea is hidden. Renders flat, full-width
                buttons that fit the vertical mobile menu. */}
            <div className={styles.mobileCenterActions}>
              {mode === 'view-only' && (
                <button
                  type="button"
                  className={styles.navLink}
                  onClick={() => { onDownloadPdf?.(); setIsMenuOpen(false); }}
                >
                  PDF ⬇️
                </button>
              )}
              {(mode === 'edit-auth' || mode === 'edit-guest') && (
                <>
                {mode === 'edit-auth' && (
                  <button
                    type="button"
                    className={styles.navLink}
                    onClick={() => { onSave?.(); setIsMenuOpen(false); }}
                    disabled={syncStatus === 'saving'}
                  >
                    {syncStatus === 'synced' && '✅ Saved'}
                    {syncStatus === 'saving' && '⏳ Saving...'}
                    {syncStatus === 'offline' && '⚠️ Offline (Saved locally)'}
                    {syncStatus === 'error' && '⚠️ Error (Saved locally)'}
                    {(syncStatus === 'idle' || !syncStatus) && '💾 Save'}
                  </button>
                )}
                  <button
                    type="button"
                    className={styles.navLink}
                    onClick={() => { onDownloadPdf?.(); setIsMenuOpen(false); }}
                  >
                    PDF ⬇️
                  </button>
                  <button
                    type="button"
                    className={styles.navLink}
                    onClick={() => { onDownloadDocx?.(); setIsMenuOpen(false); }}
                  >
                    DOCX ⬇️
                  </button>
{/*                   <button
                    type="button"
                    className={styles.navLink}
                    onClick={() => { onDownloadJpeg?.(); setIsMenuOpen(false); }}
                  >
                    ⬇️Download JPEG
                  </button> */}
                </>
              )}
            </div>
            <div className={styles.mobileIconRow}>
              <ThemeToggle />
              <Link
                href="/privacy"
                className={styles.iconButton}
                aria-label="Privacy Policy"
                title="Privacy Policy"
                onClick={() => setIsMenuOpen(false)}
              >
                ℹ️
              </Link>
              <Link
                href="/terms"
                className={styles.iconButton}
                aria-label="Terms of Use"
                title="Terms of Use"
                onClick={() => setIsMenuOpen(false)}
              >
                ©️
              </Link>
            </div>
            {userEmail ? (
              <>
                <span className={styles.mobileUserEmail}>{userEmail}</span>
                <LogoutButton className={styles.navButton} />
              </>
            ) : (
              <>
                <Link
                  href="/signup"
                  className={styles.navLink}
                  onClick={() => setIsMenuOpen(false)}
                >
                  Sign up
                </Link>
                <Link
                  href="/login?callbackUrl=/resumes"
                  className={styles.navLink}
                  onClick={() => setIsMenuOpen(false)}
                >
                  Log in
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}