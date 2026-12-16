// src/contexts/BroadcastContext.tsx
'use client';
import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { BroadcastMessage } from '@/components/Broadcast/BroadcastModal';
import BroadcastModal from '@/components/Broadcast/BroadcastModal';

type BroadcastContextType = {
  dismissBroadcast: () => void;
};

const BroadcastContext = createContext<BroadcastContextType>({ dismissBroadcast: () => {} });

export function useBroadcast() {
  return useContext(BroadcastContext);
}

export function BroadcastProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<BroadcastMessage[] | null>(null);
  const [visible, setVisible] = useState(false);

  const dismissBroadcast = useCallback(() => {
    localStorage.setItem('broadcastDismissedDate', new Date().toDateString());
    setVisible(false);
  }, []);

  useEffect(() => {
    const dismissedDate = localStorage.getItem('broadcastDismissedDate');
    const today = new Date().toDateString();
    if (dismissedDate === today) return;

    fetch('/api/broadcast')
      .then(res => res.json())
      .then(data => {
        if (data.messages && data.messages.length > 0) {
          setMessages(data.messages);
          setVisible(true);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <BroadcastContext.Provider value={{ dismissBroadcast }}>
      {children}
      {visible && messages && (
        <BroadcastModal messages={messages} onClose={dismissBroadcast} />
      )}
    </BroadcastContext.Provider>
  );
}