// src/contexts/ProgressContext.tsx
'use client';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  Suspense,
  type ReactNode,
} from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

type ProgressContextType = {
  isProgressing: boolean;
  progressPercent: number;
  startProgress: () => void;
  completeProgress: () => void;
};

const ProgressContext = createContext<ProgressContextType | null>(null);

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    // Return a no-op fallback instead of throwing.
    return {
      isProgressing: false,
      progressPercent: 0,
      startProgress: () => {},
      completeProgress: () => {},
    };
  }
  return ctx;
}

function ProgressTracker({ children }: { children: ReactNode }) {
  const [isProgressing, setIsProgressing] = useState(false);
  const [progressPercent, setProgressPercent] = useState(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const clearTimers = useCallback(() => {
    if (tickRef.current !== null) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (timeoutRef.current !== null) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const startProgress = useCallback(() => {
    clearTimers();
    setIsProgressing(true);
    setProgressPercent(10);
    let current = 10;
    tickRef.current = setInterval(() => {
      // Asymptotic creep toward 90% — fast at first, then slower
      current += (90 - current) * 0.08;
      if (current >= 89.5) {
        if (tickRef.current !== null) clearInterval(tickRef.current);
        tickRef.current = null;
        setProgressPercent(90);
      } else {
        setProgressPercent(current);
      }
    }, 60);
  }, [clearTimers]);

  const completeProgress = useCallback(() => {
    clearTimers();
    setProgressPercent(100);
    timeoutRef.current = setTimeout(() => {
      setIsProgressing(false);
      setProgressPercent(0);
    }, 400);
  }, [clearTimers]);

  // Auto-trigger on route change
  useEffect(() => {
    // Defer startProgress to the next tick to avoid the
    // "synchronous setState in effect" React 19 lint error.
    const startId = setTimeout(() => {
      startProgress();
    }, 0);
    const completeId = setTimeout(() => {
      completeProgress();
    }, 250);
    return () => {
      clearTimeout(startId);
      clearTimeout(completeId);
      clearTimers();
    };
  }, [pathname, searchParams, startProgress, completeProgress, clearTimers]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  return (
    <ProgressContext.Provider
      value={{ isProgressing, progressPercent, startProgress, completeProgress }}
    >
      {children}
    </ProgressContext.Provider>
  );
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const fallbackValue: ProgressContextType = {
    isProgressing: false,
    progressPercent: 0,
    startProgress: () => {},
    completeProgress: () => {},
  };

  return (
    <Suspense
      fallback={
        <ProgressContext.Provider value={fallbackValue}>
          {children}
        </ProgressContext.Provider>
      }
    >
      <ProgressTracker>{children}</ProgressTracker>
    </Suspense>
  );
}