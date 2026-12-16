'use client';
import { useContext } from 'react';
import { ThemeContext } from '@/contexts/ThemeContext';

export default function ThemeToggle() {
  // Use useContext directly with fallback instead of useTheme hook that throws
  const context = useContext(ThemeContext);
  
  // If context is not available (e.g., in error pages), render disabled placeholder
  if (!context) {
    return (
      <button
        aria-label="Toggle dark mode"
        disabled
        style={{
          background: 'none',
          border: 'none',
          cursor: 'not-allowed',
          fontSize: '1.2rem',
          padding: '0px',
          borderRadius: '999px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: 0.5,
        }}
      >
        🌙
      </button>
    );
  }
  
  const { theme, toggle } = context;
  
  return (
    <button
      onClick={toggle}
      aria-label="Toggle dark mode"
      style={{
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        fontSize: '1.2rem',
        padding: '0px',
        borderRadius: '999px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {theme === 'light' ? '🌙' : '☀️'}
    </button>
  );
}