'use client';
import { createContext, useContext, useState, useCallback } from 'react';

export type NavbarMode = 'default' | 'edit-auth' | 'edit-guest' | 'view-only';
export type SyncStatus = 'idle' | 'saving' | 'synced' | 'offline' | 'error';

export interface NavbarConfig {
  mode: NavbarMode;
  syncStatus?: SyncStatus;
  onSave?: () => Promise<void>;
  onDownloadPdf?: () => Promise<void>;
  onDownloadDocx?: () => Promise<void>;
  onToggleSidebar?: () => void;
}

interface NavbarContextValue extends NavbarConfig {
  setNavbarConfig: (cfg: Partial<NavbarConfig>) => void;
}

const NavbarContext = createContext<NavbarContextValue>({
  mode: 'default',
  setNavbarConfig: () => {},
});

export const useNavbarConfig = () => useContext(NavbarContext);

export function NavbarProvider({ children }: { children: React.ReactNode }) {
  const [cfg, setCfg] = useState<NavbarConfig>({ mode: 'default' });

  const setNavbarConfig = useCallback((update: Partial<NavbarConfig>) => {
    setCfg(prev => ({ ...prev, ...update }));
  }, []);

  return (
    <NavbarContext.Provider value={{ ...cfg, setNavbarConfig }}>
      {children}
    </NavbarContext.Provider>
  );
}