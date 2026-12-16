// src/app/challenge/page.tsx
import { Suspense } from 'react';
import AppShell from '@/components/AppShell/AppShell';
import ChallengeContent from './ChallengeContent';

export const dynamic = 'force-dynamic';

export default function ChallengePage() {
  return (
    <AppShell>
      <Suspense
        fallback={
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minHeight: '100vh',
            }}
          >
            <p>Loading security check…</p>
          </div>
        }
      >
        <ChallengeContent />
      </Suspense>
    </AppShell>
  );
}