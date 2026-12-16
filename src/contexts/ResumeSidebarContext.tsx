'use client';

import { createContext, useContext, useState, useEffect } from 'react';

type SidebarContextType = {
  isOpen: boolean;
  toggle: () => void;
  close: () => void;
};

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function ResumeSidebarProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handler = () => setIsOpen(v => !v);
    window.addEventListener('mycv:toggle-sidebar', handler);
    return () => window.removeEventListener('mycv:toggle-sidebar', handler);
  }, []);

  return (
    <SidebarContext.Provider value={{ isOpen, toggle: () => setIsOpen(v => !v), close: () => setIsOpen(false) }}>
      {children}
    </SidebarContext.Provider>
  );
}

export function useResumeSidebar() {
  const ctx = useContext(SidebarContext);
  if (!ctx) throw new Error('useResumeSidebar must be used within ResumeSidebarProvider');
  return ctx;
}