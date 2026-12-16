// src/contexts/TurnstileContext.tsx
'use client';

import { createContext, useContext, useState, useCallback, useRef } from 'react';
import TurnstileModal from '@/components/Turnstile/TurnstileModal';

type TurnstileContextType = {
  requestChallenge: (purpose: string) => Promise<string>;
};

const TurnstileContext = createContext<TurnstileContextType | null>(null);

export function useTurnstile() {
  const ctx = useContext(TurnstileContext);
  if (!ctx) throw new Error('useTurnstile must be used within TurnstileProvider');
  return ctx;
}

export function TurnstileProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [resetKey, setResetKey] = useState(0);
  const resolverRef = useRef<{
    resolve: (token: string) => void;
    reject: (error: Error) => void;
  } | null>(null);

  const requestChallenge = useCallback((purposeText: string): Promise<string> => {
    setPurpose(purposeText);
    setResetKey((k) => k + 1);
    setIsOpen(true);
    return new Promise<string>((resolve, reject) => {
      resolverRef.current = { resolve, reject };
    });
  }, []);

  const handleVerify = useCallback((token: string) => {
    setIsOpen(false);
    resolverRef.current?.resolve(token);
    resolverRef.current = null;
  }, []);

  const handleError = useCallback(() => {
    setResetKey((k) => k + 1);
  }, []);

  return (
    <TurnstileContext.Provider value={{ requestChallenge }}>
      {children}
      {isOpen && (
        <TurnstileModal
          key={resetKey}
          purpose={purpose}
          onVerify={handleVerify}
          onError={handleError}
        />
      )}
    </TurnstileContext.Provider>
  );
}