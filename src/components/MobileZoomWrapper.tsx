'use client';
import { useState, useEffect } from 'react';
import { TransformWrapper, TransformComponent } from 'react-zoom-pan-pinch';

type Props = {
  children: React.ReactNode;
};

export default function MobileZoomWrapper({ children }: Props) {
  const [isMobile, setIsMobile] = useState(false);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // 🚨 THE FIX: Instantly lock zoom/pan when a drag handle is touched
  useEffect(() => {
    if (!isMobile) return;

    const handleTouchStart = (e: TouchEvent) => {
      const target = e.target as HTMLElement;
      // Check if the touch started on a drag handle or inside one
      if (target.closest('[data-drag-handle="true"]')) {
        setIsLocked(true);
        // Prevent the browser from scrolling or selecting text
        e.preventDefault(); 
      }
    };

    const handleTouchEnd = () => {
      // Unlock when the finger is lifted
      setIsLocked(false);
    };

    // Use capture phase to intercept BEFORE react-zoom-pan-pinch sees it
    document.addEventListener('touchstart', handleTouchStart, { passive: false, capture: true });
    document.addEventListener('touchend', handleTouchEnd, { capture: true });
    document.addEventListener('touchcancel', handleTouchEnd, { capture: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart, { capture: true });
      document.removeEventListener('touchend', handleTouchEnd, { capture: true });
      document.removeEventListener('touchcancel', handleTouchEnd, { capture: true });
    };
  }, [isMobile]);

  if (!isMobile) {
    return <>{children}</>;
  }

  return (
    <TransformWrapper
      disabled={isLocked} // 👈 Instantly disables zoom/pan while dragging
      initialScale={1}
      minScale={1}
      maxScale={4}
      limitToBounds={false}
      centerOnInit
      wheel={{ step: 0.1 }}
    >
      <TransformComponent
        wrapperStyle={{ width: '100%', height: '100%' }}
        contentStyle={{ width: '100%', height: '100%' }}
      >
        {children}
      </TransformComponent>
    </TransformWrapper>
  );
}