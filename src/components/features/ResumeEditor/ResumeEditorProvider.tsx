// src/components/features/ResumeEditor/ResumeEditorProvider.tsx
'use client';
import { createContext, useContext, useEffect, useMemo, useState, useCallback, useTransition } from 'react';
import {
  disablePrivateShareAction,
  enablePrivateShareAction,
  publishPublicResumeAction,
  saveCurrentUserResumeAction,
  unpublishPublicResumeAction,
} from '@/app/actions/resumeActions';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import type { SavedResumeExtras } from '@/components/PageComponents/EditableResume/EditableResumeClientPage.types';
import type { AccessMode, PublicShareChoice } from '@/components/PageComponents/EditableResume/Access/accessTypes';
import type { SyncStatus } from '@/contexts/NavbarContext';
import {
  getFallbackNameParts,
  getInitialAccessMode,
} from '@/components/PageComponents/EditableResume/Access/accessHelpers';
import type { PublicIdentifierSelection } from '@/lib/shareIdentifiers';
import { saveGuestResume } from '@/lib/guestResumes';
import { useProgress } from '@/contexts/ProgressContext';

type ResumeEditorContextType = {
  resume: ResumeDocument & SavedResumeExtras;
  setResume: React.Dispatch<React.SetStateAction<ResumeDocument & SavedResumeExtras>>;
  isAuthenticated: boolean;
  deviceId: string | null;
  whatsappVerified: boolean;
  whatsappNumber: string | null;
  pageFlowMode: 'section' | 'block';
  setPageFlowMode: (mode: 'section' | 'block') => void;
  editingSectionId: string | null;
  setEditingSectionId: (id: string | null) => void;
  isSidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  accessMode: AccessMode;
  setAccessMode: (mode: AccessMode) => void;
  publicShareChoice: PublicShareChoice;
  setPublicShareChoice: (choice: PublicShareChoice) => void;
  generatedFirstName: string;
  setGeneratedFirstName: (name: string) => void;
  generatedLastName: string;
  setGeneratedLastName: (name: string) => void;
  phoneIdentifier: string;
  setPhoneIdentifier: (phone: string) => void;
  emailIdentifier: string;
  setEmailIdentifier: (email: string) => void;
  saveResume: () => Promise<string | null>;
  syncStatus: SyncStatus;
  isDragging: boolean;
  setIsDragging: React.Dispatch<React.SetStateAction<boolean>>;
  userEmail: string | null;
  enablePrivateShare: () => void;
  disablePrivateShare: () => void;
  publishPublicResume: () => void;
  unpublishPublicResume: () => void;
  makeResumeMeOnly: () => void;
  handleExport: (format: 'pdf' | 'docx' | 'jpeg') => void;
  isWhatsAppEnabled: boolean;
};

const ResumeEditorContext = createContext<ResumeEditorContextType | null>(null);

export function useResumeEditorContext() {
  const ctx = useContext(ResumeEditorContext);
  if (!ctx) throw new Error('useResumeEditorContext must be used within ResumeEditorProvider');
  return ctx;
}

type Props = {
  initialResume: ResumeDocument & SavedResumeExtras;
  isAuthenticated: boolean;
  whatsappVerified?: boolean;
  whatsappNumber?: string | null;
  isWhatsAppEnabled?: boolean;
  userEmail?: string | null;
  children: React.ReactNode;
};

export function ResumeEditorProvider({
  initialResume,
  isAuthenticated,
  whatsappVerified = false,
  whatsappNumber = null,
  isWhatsAppEnabled = true,
  userEmail = null,
  children,
}: Props) {
  const [resume, setResume] = useState<ResumeDocument & SavedResumeExtras>(initialResume);
  const fallbackNameParts = useMemo(() => getFallbackNameParts(initialResume), [initialResume]);
  const [pageFlowMode, setPageFlowMode] = useState<'section' | 'block'>('section');
  const { startProgress, completeProgress } = useProgress();
  const handlePageFlowModeChange = useCallback((mode: 'section' | 'block') => {
    setPageFlowMode(mode);
    setResume((prev) => ({
      ...prev,
      pageFlowMode: mode,
      updatedAt: new Date().toISOString(),
    }));
  }, []);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [accessMode, setAccessMode] = useState<AccessMode>(() => getInitialAccessMode(initialResume));
  const [publicShareChoice, setPublicShareChoice] = useState<PublicShareChoice>('generatedName');
  const [generatedFirstName, setGeneratedFirstName] = useState(fallbackNameParts.firstName);
  const [generatedLastName, setGeneratedLastName] = useState(fallbackNameParts.lastName);
  const [phoneIdentifier, setPhoneIdentifier] = useState(whatsappNumber ?? '');
  const [emailIdentifier, setEmailIdentifier] = useState('');

  const [prevWhatsappNumber, setPrevWhatsappNumber] = useState(whatsappNumber);
  if (whatsappNumber !== prevWhatsappNumber) {
    setPrevWhatsappNumber(whatsappNumber);
    if (whatsappNumber) {
      setPhoneIdentifier(whatsappNumber);
    }
  }

  // We only need the transition starters to prevent UI blocking.
  // The boolean pending states and error states were never exposed to the context value,
  // so they were "ghost states" that updated but were never read by the UI.
  const [, startSavingTransition] = useTransition();
  const [, startPrivateTransition] = useTransition();
  const [, startPublicTransition] = useTransition();

  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [isDragging, setIsDragging] = useState(false);
  const getOfflineKey = useCallback((id: string) => `mycv-offline-resume-${id}`, []);
  const [deviceId] = useState<string | null>(() => {
    if (typeof window === 'undefined' || isAuthenticated) return null;
    let stored = localStorage.getItem('cvds-guest-id');
    if (!stored) {
      stored = `guest-${Math.random().toString(36).substring(2)}-${Date.now()}`;
      localStorage.setItem('cvds-guest-id', stored);
    }
    return stored;
  });

const saveResume = useCallback(async (): Promise<string | null> => {
  startProgress();
  setSyncStatus('saving');
  
  try {
    let resultId: string | null = null;
    const offlineKey = getOfflineKey(resume.id);

    if (isAuthenticated) {
      resultId = await new Promise((resolve) => {
        startSavingTransition(async () => {
          const result = await saveCurrentUserResumeAction(resume);
          if (!result.success || !result.resume) {
            resolve(null);
            return;
          }
          setResume(result.resume);
          resolve(result.resume.id);
        });
      });
    } else {
      if (!deviceId) {
        setSyncStatus('error');
        return null;
      }
      try {
        const result = await saveGuestResume(deviceId, resume);
        if (result.success && result.resumeId) {
          sessionStorage.setItem('last-guest-resume-id', result.resumeId);
          resultId = result.resumeId;
        }
      } catch {
        // ignore guest save errors, will fall through to offline storage
      }
    }

    if (resultId) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem(offlineKey);
      }
      setSyncStatus('synced');
      setTimeout(() => setSyncStatus('idle'), 2000);
      return resultId;
    } else {
      throw new Error('Save returned no result');
    }
  } catch (error) {
    console.warn('[AutoSave] Network error. Saving to local storage.', error);
    try {
      if (typeof window !== 'undefined') {
        const offlineKey = getOfflineKey(resume.id);
        localStorage.setItem(offlineKey, JSON.stringify(resume));
        setSyncStatus('offline');
      }
    } catch (storageError) {
      console.error('[AutoSave] LocalStorage failed.', storageError);
      setSyncStatus('error');
    }
    return null;
  } finally {
    completeProgress();
  }
}, [isAuthenticated, resume, deviceId, startProgress, completeProgress, startSavingTransition, getOfflineKey]);

useEffect(() => {
  if (!isAuthenticated) return;
  const autoSaveEnv = process.env.NEXT_PUBLIC_AUTO_SAVE ?? '30';
  if (autoSaveEnv.toLowerCase() === 'off') return;
  const seconds = autoSaveEnv.toLowerCase() === 'true' ? 30 : Number(autoSaveEnv);
  if (isNaN(seconds) || seconds <= 0) return;
  
  const intervalId = setInterval(() => {
    if (navigator.onLine) {
      saveResume();
    }
  }, seconds * 1000);
  
  return () => clearInterval(intervalId);
}, [saveResume, isAuthenticated]);

// ── OFFLINE RECOVERY & NETWORK LISTENERS ──
useEffect(() => {
  if (typeof window === 'undefined') return;

  const offlineKey = getOfflineKey(resume.id);
  const pendingData = localStorage.getItem(offlineKey);
  
  // Defer to next tick to avoid React 19 "setState in effect" cascading render warning
  const syncTimeout = setTimeout(() => {
    if (pendingData && navigator.onLine) {
      console.log('[AutoSave] Found pending offline changes. Attempting to sync...');
      saveResume();
    } else if (pendingData && !navigator.onLine) {
      setSyncStatus('offline');
    }
  }, 0);

  const handleOnline = () => {
    console.log('[AutoSave] Network restored. Syncing...');
    const hasOfflineData = localStorage.getItem(offlineKey);
    if (hasOfflineData || syncStatus === 'offline' || syncStatus === 'error') {
      saveResume();
    }
  };

  const handleOffline = () => {
    console.log('[AutoSave] Network lost.');
    setSyncStatus('offline');
  };

  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);

  return () => {
    clearTimeout(syncTimeout);
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}, [resume.id, saveResume, syncStatus, getOfflineKey]);

  const handleExport = useCallback(async (format: 'pdf' | 'docx' | 'jpeg') => {
    const id = await saveResume();
    if (!id) return;
    if (!isAuthenticated) {
      try {
        const res = await fetch('/api/guest/export', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resume, format }),
        });
        if (res.ok) {
          const blob = await res.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${resume.title || 'resume'}.${format}`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
        }
      } catch (e) {
        console.error('Export failed', e);
      }
    } else {
      window.open(`/api/export/${format}?resumeId=${id}`, '_blank');
    }
  }, [saveResume, resume, isAuthenticated]);

  const enablePrivateShare = useCallback(() => {
    if (!isAuthenticated) return;
    startPrivateTransition(async () => {
      const result = await enablePrivateShareAction(resume.id);
      if (result.success && result.resume) {
        setResume(result.resume);
        setAccessMode('privateLink');
      }
    });
  }, [isAuthenticated, resume.id, setAccessMode]);

  const disablePrivateShare = useCallback(() => {
    if (!isAuthenticated) return;
    startPrivateTransition(async () => {
      const result = await disablePrivateShareAction(resume.id);
      if (result.success && result.resume) {
        setResume(result.resume);
        if (!result.resume.publicShareEnabled) setAccessMode('meOnly');
      }
    });
  }, [isAuthenticated, resume.id, setAccessMode]);

  const publishPublicResume = useCallback(() => {
    if (!isAuthenticated) return;
    if (publicShareChoice === 'phone' && !whatsappVerified) {
      return;
    }
    startPublicTransition(async () => {
      const selection: PublicIdentifierSelection = publicShareChoice === 'phone'
        ? { type: 'phone', value: whatsappNumber ?? phoneIdentifier }
        : publicShareChoice === 'email'
        ? { type: 'email', value: userEmail || emailIdentifier }
        : { type: 'generatedName', firstName: generatedFirstName, lastName: generatedLastName };
      const result = await publishPublicResumeAction(resume.id, selection);
      if (result.success && result.resume) {
        setResume(result.resume);
        setAccessMode('publicPresence');
      }
    });
  }, [isAuthenticated, resume.id, publicShareChoice, phoneIdentifier, emailIdentifier, generatedFirstName, generatedLastName, whatsappVerified, whatsappNumber, userEmail, setAccessMode]);

  const unpublishPublicResume = useCallback(() => {
    if (!isAuthenticated) return;
    startPublicTransition(async () => {
      const result = await unpublishPublicResumeAction(resume.id);
      if (result.success && result.resume) {
        setResume(result.resume);
        if (!result.resume.privateShareEnabled) setAccessMode('meOnly');
      }
    });
  }, [isAuthenticated, resume.id, setAccessMode]);

  const makeResumeMeOnly = useCallback(() => {
    if (!isAuthenticated) return;
    startPublicTransition(async () => {
      let nextResume = resume;
      if (resume.publicShareEnabled) {
        const res = await unpublishPublicResumeAction(resume.id);
        if (res.success && res.resume) nextResume = res.resume;
      }
      if (nextResume.privateShareEnabled) {
        const res = await disablePrivateShareAction(nextResume.id);
        if (res.success && res.resume) nextResume = res.resume;
      }
      setResume(nextResume);
      setAccessMode('meOnly');
    });
  }, [isAuthenticated, resume, setAccessMode]);

  const value = useMemo(() => ({
    resume, setResume, isAuthenticated, deviceId, isWhatsAppEnabled,
    whatsappVerified, whatsappNumber, userEmail,
    pageFlowMode, setPageFlowMode: handlePageFlowModeChange,
    editingSectionId, setEditingSectionId,
    isSidebarOpen, setSidebarOpen,
    accessMode, setAccessMode,
    publicShareChoice, setPublicShareChoice,
    generatedFirstName, setGeneratedFirstName,
    generatedLastName, setGeneratedLastName,
    phoneIdentifier, setPhoneIdentifier,
    emailIdentifier, setEmailIdentifier,
    saveResume, handleExport, syncStatus, isDragging, setIsDragging,
    enablePrivateShare, disablePrivateShare, publishPublicResume, unpublishPublicResume, makeResumeMeOnly
  }), [
    resume, isAuthenticated, deviceId, isWhatsAppEnabled, whatsappVerified, whatsappNumber, userEmail,
    pageFlowMode, editingSectionId, isSidebarOpen, accessMode, publicShareChoice, 
    generatedFirstName, generatedLastName, phoneIdentifier, emailIdentifier, saveResume, syncStatus, isDragging, setIsDragging,
    handleExport, enablePrivateShare, disablePrivateShare, publishPublicResume, 
    unpublishPublicResume, makeResumeMeOnly,handlePageFlowModeChange
  ]);

  return <ResumeEditorContext.Provider value={value}>{children}</ResumeEditorContext.Provider>;
}