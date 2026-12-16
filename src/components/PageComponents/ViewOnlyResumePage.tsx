// src/components/PageComponents/ViewOnlyResumePage.tsx
'use client';

import { useEffect, useCallback } from 'react';
import ResumeCanvas from '@/components/PageComponents/ResumeCanvas/ResumeCanvas';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import { createInitialResumeDocument } from '@/components/SectionBuilder/CommonSections';
import { useNavbarConfig } from '@/contexts/NavbarContext';
import { useTurnstile } from '@/contexts/TurnstileContext';
import { useProgress } from '@/contexts/ProgressContext';
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import MobileZoomWrapper from '@/components/MobileZoomWrapper';

type Props = {
  resume?: ResumeDocument;
};

type ChallengeResponse = {
  challengeRequired?: boolean;
  purpose?: string;
  error?: string;
};

export default function ViewOnlyResumePage({ resume }: Props) {
  const resumeToRender = resume ?? createInitialResumeDocument();
  const { setNavbarConfig } = useNavbarConfig();
  const { requestChallenge } = useTurnstile();
  const { startProgress, completeProgress } = useProgress();
  const handleDownload = useCallback(
    async (format: 'pdf' | 'docx' | 'jpeg') => {
      startProgress();
      try {
        const makeRequest = async (
          token?: string
        ): Promise<Response> => {
          const headers: Record<string, string> = {
            'Content-Type': 'application/json',
          };
          if (token) headers['X-Turnstile-Token'] = token;
          return fetch('/api/guest/export', {
            method: 'POST',
            headers,
            body: JSON.stringify({ resume: resumeToRender, format }),
          });
        };

        try {
          let response = await makeRequest();
          if (response.status === 403) {
            const data = (await response.json()) as ChallengeResponse;
            if (data.challengeRequired) {
              const challengeToken = await requestChallenge(
                data.purpose ||
                  'Please verify to download this resume.'
              );
              response = await makeRequest(challengeToken);
            } else {
              console.error(
                'Export failed:',
                data.error || 'Unknown error'
              );
              return;
            }
          }
          if (!response.ok) {
            throw new Error(`Export failed with status ${response.status}`);
          }
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          const ext = format === 'jpeg' ? 'jpg' : format;
          a.download = `${resumeToRender.title || 'resume'}.${ext}`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
        } catch (error) {
          console.error('Export error:', error);
        }
      } finally {
        completeProgress();
      }
    },
    [resumeToRender, requestChallenge, startProgress, completeProgress]
  );

  useEffect(() => {
    setNavbarConfig({
      mode: 'view-only',
      onDownloadPdf: () => handleDownload('pdf'),
      onDownloadDocx: () => handleDownload('docx'),
      /* onDownloadJpeg: () => handleDownload('jpeg'), */
    });
    return () => setNavbarConfig({ mode: 'default' });
  }, [setNavbarConfig, handleDownload]);

  return (
    <div
      style={{ background: 'var(--bg-primary)', minHeight: '100vh' }}
    >
{/*       <TransformWrapper
        initialScale={1}
        minScale={1}
        maxScale={4}
        limitToBounds={false}
        centerOnInit
      >
        <TransformComponent 
          wrapperStyle={{ width: "100%", minHeight: "100vh" }}
          contentStyle={{ width: "100%" }}
        >
          <ResumeCanvas
            sections={resumeToRender.sections}
            dividerMode="all"
          />
        </TransformComponent>
      </TransformWrapper> */}
      <MobileZoomWrapper>
        <ResumeCanvas
          sections={resumeToRender.sections}
          dividerMode="all"
        />
      </MobileZoomWrapper>
    </div>
  );
}