'use client';

import {
  forwardRef,
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type MutableRefObject,
} from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import styles from './PrimaryComponents.module.css';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
};

const DragHandle = forwardRef<HTMLButtonElement, Props>(
  function DragHandle({ label, className, disabled, ...buttonProps }, ref) {
    const localRef = useRef<HTMLButtonElement | null>(null);

    useEffect(() => {
      const node = localRef.current;
      if (!node) return;

      // 1. FREEZE: Lock all scrollable ancestors immediately on touch
      const freezeScroll = () => {
        let el: HTMLElement | null = node;
        while (el) {
          const style = window.getComputedStyle(el);
          const isScrollable =
            style.overflow === 'auto' ||
            style.overflow === 'scroll' ||
            style.overflowY === 'auto' ||
            style.overflowY === 'scroll' ||
            style.overflowX === 'auto' ||
            style.overflowX === 'scroll';

          if (isScrollable && el.dataset.scrollFrozen === undefined) {
            // Store original inline style (or 'none' if empty) so we can restore it later
            el.dataset.scrollFrozen = el.style.overflow || 'none';
            el.style.overflow = 'hidden';
          }
          el = el.parentElement;
        }
      };

      // 2. UNFREEZE: Restore scrolling when finger lifts
      const unfreezeScroll = () => {
        let el: HTMLElement | null = node;
        while (el) {
          if (el.dataset.scrollFrozen !== undefined) {
            const original = el.dataset.scrollFrozen;
            if (original === 'none') {
              el.style.removeProperty('overflow');
            } else {
              el.style.overflow = original;
            }
            delete el.dataset.scrollFrozen;
          }
          el = el.parentElement;
        }
      };

      // Attach native listeners to intercept before React/Browser can scroll
      node.addEventListener('touchstart', freezeScroll, { passive: true });
      node.addEventListener('pointerdown', freezeScroll);

      node.addEventListener('touchend', unfreezeScroll);
      node.addEventListener('touchcancel', unfreezeScroll);
      node.addEventListener('pointerup', unfreezeScroll);
      node.addEventListener('pointercancel', unfreezeScroll);

      return () => {
        node.removeEventListener('touchstart', freezeScroll);
        node.removeEventListener('pointerdown', freezeScroll);
        node.removeEventListener('touchend', unfreezeScroll);
        node.removeEventListener('touchcancel', unfreezeScroll);
        node.removeEventListener('pointerup', unfreezeScroll);
        node.removeEventListener('pointercancel', unfreezeScroll);
      };
    }, []);

    return (
      <button
        {...buttonProps}
        ref={(node) => {
          localRef.current = node;
          if (typeof ref === 'function') {
            ref(node);
          } else if (ref) {
            (ref as MutableRefObject<HTMLButtonElement | null>).current = node;
          }
        }}
        type="button"
        disabled={disabled}
        className={cx(styles.primaryRoot, styles.dragHandle, className)}
        aria-label={label}
      >
        <span 
          aria-hidden="true" 
          style={{ 
            pointerEvents: 'none', // Forces touch to hit the button, not the text
            userSelect: 'none',
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none'
          }}
        >
          ::
        </span>
      </button>
    );
  }
);

export default DragHandle;