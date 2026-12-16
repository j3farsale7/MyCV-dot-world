'use client';

import { useEffect } from 'react';

export default function MobileViewportLock() {
  useEffect(() => {
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    if (!viewportMeta) return;

    const updateViewport = () => {
      // Define your mobile breakpoint (768px is standard)
      const isMobile = window.innerWidth <= 768; 
      
      if (isMobile) {
        // LOCK: Prevent native mobile zoom so react-zoom-pan-pinch can take over
        viewportMeta.setAttribute(
          'content',
          'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no'
        );
      } else {
        // UNLOCK: Restore native desktop zoom (Ctrl+/Cmd+) for accessibility
        viewportMeta.setAttribute(
          'content',
          'width=device-width, initial-scale=1'
        );
      }
    };

    // Set it immediately on mount
    updateViewport();

    // Update it if the user resizes the window across the breakpoint
    window.addEventListener('resize', updateViewport);
    
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  // This component renders nothing to the DOM
  return null;
}