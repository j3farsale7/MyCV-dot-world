// src/components/features/ResumeEditor/ResumeEditorLayout.tsx
'use client';
import Link from 'next/link';
import { useEffect, useMemo, useCallback, useState, useRef, useSyncExternalStore } from 'react';
import { cx } from '@/components/CoreComponents/classNames';
import coreStyles from '@/components/CoreComponents/CoreComponents.module.css';
import type { ResumeSection } from '@/components/ResumeData/resumeTypes';
import type { DividerMode } from '@/components/ResumeData/resumeLayoutTypes';
import { createSectionSlots } from '@/components/ResumeData/sectionSlotHelpers';
import { createCustomSection } from '@/components/SectionBuilder/CommonSections';
import { scrollAndFocus } from '@/utils/scrollAndFocus';
import EditableResumeControlPanel from '@/components/PageComponents/EditableResume/EditableResumeControlPanel';
import styles from '@/components/PageComponents/EditableResume/EditableResumePage.module.css';
import ResumeAccessPanel from '@/components/PageComponents/EditableResume/Access/ResumeAccessPanel';
import {
  createAbsoluteUrlForCopy,
  createPrivateSharePath,
  createPublicSharePath,
} from '@/components/PageComponents/EditableResume/Access/accessHelpers';
import SectionEditModal from '@/components/PageComponents/EditableResume/SectionEditModal/SectionEditModal';
import PageFlowControls from '@/components/PageComponents/EditableResume/PageFlow/PageFlowControls';
import ResumePagedView from '@/components/PageComponents/EditableResume/PageFlow/ResumePagedView';
import { useResumeEditorContext } from './ResumeEditorProvider';
import { useResumeSidebar } from '@/contexts/ResumeSidebarContext';
import { useNavbarConfig } from '@/contexts/NavbarContext';
import { useTurnstile } from '@/contexts/TurnstileContext';
import { useProgress } from '@/contexts/ProgressContext';
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import MobileZoomWrapper from '@/components/MobileZoomWrapper';
type ExportFormat = 'pdf' | 'docx' | 'jpeg';

type ChallengeResponse = {
  challengeRequired?: boolean;
  purpose?: string;
  error?: string;
};

function getExtension(format: ExportFormat): string {
  return format === 'jpeg' ? 'jpg' : format;
}

export default function ResumeEditorLayout() {
  const ctx = useResumeEditorContext();
  
  // Destructure context values to satisfy React Hooks exhaustive-deps rules
  // without causing unnecessary re-renders or infinite loops.
  const {
    resume,
    setResume,
    isDragging,
    editingSectionId,
    setEditingSectionId,
    isAuthenticated,
    saveResume,
    syncStatus,
    pageFlowMode,
    setPageFlowMode,
    accessMode,
    setAccessMode,
    publicShareChoice,
    setPublicShareChoice,
    generatedFirstName,
    setGeneratedFirstName,
    generatedLastName,
    setGeneratedLastName,
    phoneIdentifier,
    setPhoneIdentifier,
    emailIdentifier,
    setEmailIdentifier,
    makeResumeMeOnly,
    enablePrivateShare,
    disablePrivateShare,
    publishPublicResume,
    unpublishPublicResume,
    whatsappVerified,
    whatsappNumber,
    isWhatsAppEnabled,
    userEmail,
  } = ctx;

  const {
    isOpen: isSidebarOpen,
    toggle: toggleSidebar,
    close: closeSidebar,
  } = useResumeSidebar();

  const { setNavbarConfig } = useNavbarConfig();
  const { requestChallenge } = useTurnstile();
  const [dividerMode] = useState<DividerMode>('all');
  const [resumeRenderRevision, setResumeRenderRevision] = useState(0);

  const sectionSlots = useMemo(
    () => createSectionSlots(resume.sections, dividerMode),
    [resume.sections, dividerMode]
  );

  const editingSection =
    editingSectionId === null
      ? null
      : resume.sections.find((s) => s.id === editingSectionId) ?? null;

  const isPrivateShareActive = Boolean(
    resume.privateShareEnabled && resume.privateShareToken
  );
  const isPublicShareActive = Boolean(
    resume.publicShareEnabled || resume.isPublic
  );

  const privateShareUrl = createPrivateSharePath(resume.privateShareToken);
  const publicShareUrl = createPublicSharePath(
    resume.publicIdentifier ?? resume.publicSlug
  );

  const updateResumeSections = useCallback(
    (updater: (sections: ResumeSection[]) => ResumeSection[]) => {
      setResume((current) => ({
        ...current,
        sections: updater(current.sections),
        updatedAt: new Date().toISOString(),
      }));
      setResumeRenderRevision((v) => v + 1);
    },
    [setResume]
  );

  const updateSection = useCallback(
    (nextSection: ResumeSection) => {
      updateResumeSections((sections) =>
        sections.map((s) => (s.id === nextSection.id ? nextSection : s))
      );
    },
    [updateResumeSections]
  );

  const addCustomResumeSection = useCallback(() => {
    const customSectionCount = resume.sections.filter(
      (s) => s.type === 'custom'
    ).length;
    const newSection = createCustomSection({
      title: `Custom Section ${customSectionCount + 1}`,
    });
    updateResumeSections((sections) => [...sections, newSection]);
    setEditingSectionId(newSection.id);
    scrollAndFocus(`section-${newSection.id}`);
  }, [
    resume.sections,
    setEditingSectionId,
    updateResumeSections,
  ]);

  const removeSection = useCallback(
    (sectionId: string) => {
      updateResumeSections((sections) =>
        sections.filter(
          (s) => s.id !== sectionId || s.fixed || s.canRemove === false
        )
      );
      if (editingSectionId === sectionId) setEditingSectionId(null);
    },
    [editingSectionId, setEditingSectionId, updateResumeSections]
  );

  const copyToClipboard = useCallback(
    async (value: string) => {
      if (!value) return;
      const valueToCopy = createAbsoluteUrlForCopy(value);
      try {
        await navigator.clipboard.writeText(valueToCopy);
      } catch {
        /* clipboard may fail in insecure contexts */
      }
    },
    []
  );

  const resumeRef = useRef(resume);
  useEffect(() => {
    resumeRef.current = resume;
  }, [resume]);

  const triggerBrowserDownload = useCallback(
    (blob: Blob, format: ExportFormat) => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${resumeRef.current.title || 'resume'}.${getExtension(format)}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
    []
  );

  const { startProgress, completeProgress } = useProgress();

  const handleExportThenDownload = useCallback(
    async (format: ExportFormat) => {
      startProgress();
      try {
        const id = await saveResume();
        if (!id) {
          completeProgress();
          return;
        }

        if (isAuthenticated) {
          const makeRequest = async (token?: string): Promise<Response> => {
            const headers: Record<string, string> = {};
            if (token) headers['X-Turnstile-Token'] = token;
            return fetch(`/api/export/${format}?resumeId=${id}`, { headers });
          };

          try {
            let response = await makeRequest();
            if (response.status === 403) {
              const data = (await response.json()) as ChallengeResponse;
              if (data.challengeRequired) {
                const challengeToken = await requestChallenge(
                  data.purpose || 'Please verify to download your resume.'
                );
                response = await makeRequest(challengeToken);
              } else {
                console.error('Export failed:', data.error || 'Unknown error');
                return;
              }
            }
            if (response.ok) {
              const blob = await response.blob();
              triggerBrowserDownload(blob, format);
            } else {
              const errorData = (await response.json().catch(() => null)) as ChallengeResponse | null;
              console.error('Export failed:', errorData?.error || `HTTP ${response.status}`);
            }
          } catch (e) {
            console.error('Export failed', e);
          }
        } else {
          const makeGuestRequest = async (token?: string): Promise<Response> => {
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };
            if (token) headers['X-Turnstile-Token'] = token;
            return fetch('/api/guest/export', {
              method: 'POST',
              headers,
              body: JSON.stringify({ resume: resumeRef.current, format }),
            });
          };

          try {
            let response = await makeGuestRequest();
            if (response.status === 403) {
              const data = (await response.json()) as ChallengeResponse;
              if (data.challengeRequired) {
                const challengeToken = await requestChallenge(
                  data.purpose || 'Please verify to download your resume.'
                );
                response = await makeGuestRequest(challengeToken);
              } else {
                console.error('Export failed:', data.error || 'Unknown error');
                return;
              }
            }
            if (response.ok) {
              const blob = await response.blob();
              triggerBrowserDownload(blob, format);
            } else {
              console.error('Export failed:', `HTTP ${response.status}`);
            }
          } catch (e) {
            console.error('Export failed', e);
          }
        }
      } finally {
        completeProgress();
      }
    },
    [saveResume, isAuthenticated, requestChallenge, triggerBrowserDownload, startProgress, completeProgress]
  );

useEffect(() => {
  const mode = isAuthenticated ? 'edit-auth' : 'edit-guest';
  setNavbarConfig({
    mode,
    syncStatus,
    onToggleSidebar: toggleSidebar,
    onSave: async () => {
      await saveResume();
    },
    onDownloadPdf: async () => await handleExportThenDownload('pdf'),
    onDownloadDocx: async () => await handleExportThenDownload('docx'),
  });
  return () => setNavbarConfig({ mode: 'default' });
}, [
  isAuthenticated,
  setNavbarConfig,
  handleExportThenDownload,
  saveResume,
  syncStatus,
  toggleSidebar,
]);

// --- Viewport detection for mobile controls ---
  const viewportWidth = useSyncExternalStore(
    (cb) => {
      window.addEventListener('resize', cb);
      return () => window.removeEventListener('resize', cb);
    },
    () => window.innerWidth,
    () => 1024 // Server fallback (assumes desktop so isMobile is false initially)
  );
  // Adjust 768 if your navbar collapses at a different breakpoint
  const isMobile = viewportWidth < 800; 

  // --- Closable guidance state ---
  const [isGuidanceOpen, setIsGuidanceOpen] = useState(true);

  return (
    <main
      className={cx(coreStyles.coreTheme, styles.page)}
      data-sidebar-open={isSidebarOpen ? 'true' : 'false'}
    >
      {isSidebarOpen && (
        <div className={styles.sidebarBackdrop} onClick={closeSidebar} />
      )}
      <aside className={styles.sidebar} data-open={isSidebarOpen}>
        <div className={styles.sidebarInner}>
          <div className={styles.sidebarHeader}>
            <h2>Resume Controls</h2>
            <button onClick={closeSidebar} aria-label="Close">
              ×
            </button>
          </div>
          <EditableResumeControlPanel
            sections={resume.sections}
            dividerMode={dividerMode}
            onSectionsChange={(nextSections) => updateResumeSections(() => nextSections)}
            onCreateCustomSection={addCustomResumeSection}
            onDividerModeChange={() => {}}
            onRequestClose={closeSidebar}
          />
          <hr />
          <PageFlowControls mode={pageFlowMode} onModeChange={setPageFlowMode} />
          <hr />
          {isAuthenticated && (
            <ResumeAccessPanel
              accessMode={accessMode}
              onAccessModeChange={setAccessMode}
              publicShareChoice={publicShareChoice}
              onPublicShareChoiceChange={setPublicShareChoice}
              generatedFirstName={generatedFirstName}
              generatedLastName={generatedLastName}
              phoneIdentifier={phoneIdentifier}
              emailIdentifier={emailIdentifier}
              onGeneratedFirstNameChange={setGeneratedFirstName}
              onGeneratedLastNameChange={setGeneratedLastName}
              onPhoneIdentifierChange={setPhoneIdentifier}
              onEmailIdentifierChange={setEmailIdentifier}
              isAuthenticated={isAuthenticated}
              isPrivatePending={false}
              isPublicPending={false}
              isPrivateShareActive={isPrivateShareActive}
              isPublicShareActive={isPublicShareActive}
              privateShareUrl={privateShareUrl}
              publicShareUrl={publicShareUrl}
              privateShareStatus={'idle'}
              publicShareStatus={'idle'}
              shareError={null}
              onMakeMeOnly={makeResumeMeOnly}
              onEnablePrivateShare={enablePrivateShare}
              onDisablePrivateShare={disablePrivateShare}
              onPublishPublicResume={publishPublicResume}
              onUnpublishPublicResume={unpublishPublicResume}
              onCopyPrivateUrl={() => copyToClipboard(privateShareUrl)}
              onCopyPublicUrl={() => copyToClipboard(publicShareUrl)}
              whatsappVerified={whatsappVerified}
              whatsappNumber={whatsappNumber}
              isWhatsAppEnabled={isWhatsAppEnabled}
              userEmail={userEmail} 
            />
          )}
        </div>
      </aside>
      <section className={styles.resumeArea}>
        {/* <div className={styles.resumeGuidance}>
          <p>
            Click on a section to edit it. Use the Controls sidebar to manage
            sections and sharing.
          </p>
          {!isAuthenticated && (
            <p className={styles.authNotice}>
              You are editing as a guest.{' '}
              <Link href="/login">Log in</Link> if you want to save progress and be able to share your CV.
              <br />
              <small>
                Changes will be temporarily saved on the server when you download as PDF or DOCX.
              </small>
            </p>
          )}
          {resume.isDefaultTemplate && (
            <p className={styles.defaultTemplateNotice}>
              📄 This is a default template. Customize it to make it your own.
            </p>
          )}
        </div> */}

        {isGuidanceOpen && (
          <div className={styles.resumeGuidance} style={{ position: 'relative' }}>
            <button
              type="button"
              onClick={() => setIsGuidanceOpen(false)}
              aria-label="Close guidance"
              style={{
                position: 'absolute',
                top: '8px',
                right: '8px',
                background: 'rgba(128, 128, 128, 0.15)',
                border: 'none',
                borderRadius: '50%',
                width: '24px',
                height: '24px',
                cursor: 'pointer',
                color: 'var(--text-secondary)',
                fontSize: '18px',
                lineHeight: '1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 0,
              }}
            >
              ×
            </button>
            <p>
              Click on a section to edit it. Use the Controls sidebar to manage
              sections and sharing.
            </p>
            {!isAuthenticated && (
              <p className={styles.authNotice}>
                You are editing as a guest.{' '}
                <Link href="/login">Log in</Link> if you want to save progress and be able to share your CV.
                <br />
                <small>
                  Changes will be temporarily saved on the server when you download as PDF or DOCX.
                </small>
              </p>
            )}
            {resume.isDefaultTemplate && (
              <p className={styles.defaultTemplateNotice}>
                📄 This is a default template. Customize it to make it your own.
              </p>
            )}
          </div>
        )}
        {/* {isMobile && (
          <div
            style={{
              display: 'flex',
              gap: '8px', 
              padding: '3px 4px', 
              background: 'var(--bg-secondary, #f5f5f7)',
              borderBottom: '1px solid var(--border-default, #e5e5e7)', 
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={toggleSidebar}
              style={{
                padding: '8px 16px',
                borderRadius: '999px',
                border: '1px solid var(--border-default, #e5e5e7)',
                background: 'var(--bg-elevated, white)',
                color: 'var(--text-primary, #1d1d1f)',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              Controls
            </button>
             
            {isAuthenticated && (
              <button
                type="button"
                onClick={async () => await saveResume()}
                style={{
                  padding: '8px 16px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-default, #e5e5e7)',
                  background: 'var(--bg-elevated, white)',
                  color: 'var(--text-primary, #1d1d1f)',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              >
                💾 Save
              </button>
            )}
            
            <button
              type="button"
              onClick={() => handleExportThenDownload('pdf')}
              style={{
                padding: '8px 16px',
                borderRadius: '999px',
                border: '1px solid var(--border-default, #e5e5e7)',
                background: 'var(--bg-elevated, white)',
                color: 'var(--text-primary, #1d1d1f)',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              ⬇️ PDF
            </button>
            
            <button
              type="button"
              onClick={() => handleExportThenDownload('docx')}
              style={{
                padding: '8px 16px',
                borderRadius: '999px',
                border: '1px solid var(--border-default, #e5e5e7)',
                background: 'var(--bg-elevated, white)',
                color: 'var(--text-primary, #1d1d1f)',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              ⬇️ DOCX
            </button> }
          </div>
        )} */}
{/*         <TransformWrapper
          initialScale={1}
          minScale={1}
          maxScale={4}
          limitToBounds={false}
          centerOnInit
          wheel={{ step: 0.1 }} // Optional: allows mouse wheel zoom on desktop
        >
          <TransformComponent 
            wrapperStyle={{ width: "100%", height: "100%" }}
            contentStyle={{ width: "100%", height: "100%" }}
          >
            <ResumePagedView
              key={`resume-paged-view-${resume.id}-${resumeRenderRevision}-${pageFlowMode}`}
              sectionSlots={sectionSlots}
              mode={pageFlowMode}
              onOpenSection={setEditingSectionId}
              onRequestRemove={removeSection}
            />
          </TransformComponent>
        </TransformWrapper> */}

        <MobileZoomWrapper>
          <ResumePagedView
            key={`resume-paged-view-${resume.id}-${resumeRenderRevision}-${pageFlowMode}`}
            sectionSlots={sectionSlots}
            mode={pageFlowMode}
            onOpenSection={setEditingSectionId}
            onRequestRemove={removeSection}
          />
        </MobileZoomWrapper>

        <SectionEditModal
          section={editingSection}
          onSave={updateSection}
          onClose={() => setEditingSectionId(null)}
          onRequestRemove={removeSection}
        />
      </section>
    </main>
  );
}