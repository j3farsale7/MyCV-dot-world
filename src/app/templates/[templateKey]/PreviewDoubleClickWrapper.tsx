// ./app/templates/[templateKey]/PreviewDoubleClickWrapper.tsx
'use client';

import { useRef } from 'react';
import ViewOnlyResumePage from '@/components/PageComponents/ViewOnlyResumePage';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';

type Props = {
  resume: ResumeDocument;
  formAction: () => Promise<void>;
};

export default function PreviewDoubleClickWrapper({ resume, formAction }: Props) {
  const lastTapTime = useRef<number>(0);
  const DOUBLE_TAP_THRESHOLD = 350; // ms

  const handleTapOrClick = async () => {
    const now = Date.now();
    const timeSinceLastTap = now - lastTapTime.current;

    if (timeSinceLastTap > 0 && timeSinceLastTap < DOUBLE_TAP_THRESHOLD) {
      // Double tap/click detected
      lastTapTime.current = 0;
      await formAction();
    } else {
      // First tap/click - reset timer
      lastTapTime.current = now;
    }
  };

  return (
    <div
      onClick={handleTapOrClick}
      onDoubleClick={handleTapOrClick} // Fallback for desktop mouse
      style={{
        cursor: 'default',
        userSelect: 'none',
        WebkitTapHighlightColor: 'transparent',
        width: '100%',
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <ViewOnlyResumePage resume={resume} />
    </div>
  );
}