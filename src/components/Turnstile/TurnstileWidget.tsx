// src/components/Turnstile/TurnstileWidget.tsx
'use client';

import { useEffect, useRef } from 'react';

const SCRIPT_ID = 'cf-turnstile-script';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: string | HTMLElement,
        options: Record<string, unknown>
      ) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

type Props = {
  onVerify: (token: string) => void;
  onError?: () => void;
  onExpire?: () => void;
  theme?: 'light' | 'dark' | 'auto';
  size?: 'normal' | 'compact';
};

export default function TurnstileWidget({
  onVerify,
  onError,
  onExpire,
  theme = 'auto',
  size = 'normal',
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onVerifyRef = useRef(onVerify);
  const onErrorRef = useRef(onError);
  const onExpireRef = useRef(onExpire);

  // Fix for react-hooks/refs: update refs inside useEffect instead of during render
  useEffect(() => {
    onVerifyRef.current = onVerify;
    onErrorRef.current = onError;
    onExpireRef.current = onExpire;
  }, [onVerify, onError, onExpire]);

  useEffect(() => {
    const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;

    if (!siteKey) {
      console.warn('Turnstile site key not configured. Auto-passing CAPTCHA.');
      onVerifyRef.current('test-token');
      return;
    }

    const renderWidget = () => {
      if (!containerRef.current || widgetIdRef.current) return;
      if (!window.turnstile) return;

      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme,
        size,
        callback: (token: string) => onVerifyRef.current(token),
        'error-callback': () => {
          widgetIdRef.current = null;
          onErrorRef.current?.();
        },
        'expired-callback': () => {
          widgetIdRef.current = null;
          onExpireRef.current?.();
        },
      });
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.getElementById(SCRIPT_ID);
      if (existingScript) {
        const originalOnLoad = existingScript.onload;
        existingScript.onload = (e: Event) => {
          if (typeof originalOnLoad === 'function') {
            originalOnLoad.call(existingScript, e);
          }
          renderWidget();
        };
      } else {
        const script = document.createElement('script');
        script.id = SCRIPT_ID;
        script.src =
          'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = renderWidget;
        document.head.appendChild(script);
      }
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [theme, size]);

  return <div ref={containerRef} />;
}