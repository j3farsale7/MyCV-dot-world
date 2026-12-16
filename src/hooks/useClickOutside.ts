import { useEffect, RefObject } from 'react';

export function useClickOutside(
    ref: RefObject<HTMLElement | null>,
    enabled: boolean,
    onOutsideClick: () => void
) {
  useEffect(() => {
    if (!enabled) return;

    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        onOutsideClick();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [ref, enabled, onOutsideClick]);    
}