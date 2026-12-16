// src/components/PageComponents/EditableResume/EditableResumePage.tsx
import { auth } from '@/auth';
import {
  createResumeDocumentFromTemplate,
  /* getActiveResumeTemplateByKey, */
} from '@/lib/resumeTemplates';
import { ensureResumeForOwner } from '@/lib/resumes';
import { getWhatsAppStatusForUser } from '@/lib/whatsappVerification';
import { ResumeEditorProvider } from '@/components/features/ResumeEditor/ResumeEditorProvider';
import ResumeEditorLayout from '@/components/features/ResumeEditor/ResumeEditorLayout';

type Props = {
  templateKey?: string | null;
  resumeId?: string | null;
};

export default async function EditableResumePage({
  templateKey,
  resumeId,
}: Props) {
  const session = await auth();
  /* const selectedTemplate = await getActiveResumeTemplateByKey(templateKey); */
  const initialResume = session?.user?.id
    ? await ensureResumeForOwner(session.user.id, resumeId ?? 'local-resume-draft')
    : await createResumeDocumentFromTemplate(templateKey);

  // Fetch WhatsApp verification status for the authenticated user (if any).
  // For guests this resolves to { whatsappVerified: false, whatsappNumber: null, ... }
  const whatsappStatus = session?.user?.id
    ? await getWhatsAppStatusForUser(session.user.id)
    : {
        whatsappVerified: false,
        whatsappNumber: null,
        whatsappVerifiedAt: null,
      };

  const isWhatsAppEnabled = process.env.WHATSAPP_ENABLED !== 'false';
  return (
    <ResumeEditorProvider
      initialResume={initialResume}
      isAuthenticated={Boolean(session?.user?.id)}
      whatsappVerified={whatsappStatus.whatsappVerified}
      whatsappNumber={whatsappStatus.whatsappNumber}
      isWhatsAppEnabled={isWhatsAppEnabled}
      userEmail={session?.user?.email ?? null} 
    >
      <ResumeEditorLayout />
    </ResumeEditorProvider>
  );
}