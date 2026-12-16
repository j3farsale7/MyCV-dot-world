'use client';
import { useState, useEffect, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './BroadcastModal.module.css';

export type BroadcastMessage = {
  id: string;
  content: string;
};

type Props = {
  messages: BroadcastMessage[];
  onClose: () => void;
};

export default function BroadcastModal({ messages, onClose }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const goTo = useCallback((index: number) => {
    setCurrentIndex((index + messages.length) % messages.length);
  }, [messages.length]);

  const goNext = useCallback(() => goTo(currentIndex + 1), [currentIndex, goTo]);
  const goPrev = useCallback(() => goTo(currentIndex - 1), [currentIndex, goTo]);

  // Auto-advance every 10 seconds
  useEffect(() => {
    if (isPaused || messages.length <= 1) return;
    const timer = setInterval(goNext, 10000);
    return () => clearInterval(timer);
  }, [goNext, isPaused, messages.length]);

  // Pause on hover
  const handleMouseEnter = () => setIsPaused(true);
  const handleMouseLeave = () => setIsPaused(false);

  if (messages.length === 0) return null;

  const message = messages[currentIndex];

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <div
        className={styles.modal}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        <button
          className={styles.closeButton}
          onClick={onClose}
          aria-label="Close broadcast"
        >
          ×
        </button>

        <div className={styles.body}>
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {message.content}
          </ReactMarkdown>
        </div>

        <footer className={styles.footer}>
          <div className={styles.navigation}>
            <button
              className={styles.navButton}
              onClick={goPrev}
              aria-label="Previous message"
            >
              <ChevronLeft size={20} />
            </button>

            <div className={styles.dots}>
              {messages.map((_, idx) => (
                <button
                  key={idx}
                  className={`${styles.dot} ${idx === currentIndex ? styles.dotActive : ''}`}
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Message ${idx + 1}`}
                />
              ))}
            </div>

            <button
              className={styles.navButton}
              onClick={goNext}
              aria-label="Next message"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}