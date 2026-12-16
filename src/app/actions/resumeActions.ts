'use server';

import { revalidatePath } from 'next/cache';
import { auth } from '@/auth';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import type { PublicIdentifierSelection } from '@/lib/shareIdentifiers';
import { createResumeDocumentFromTemplate } from '@/lib/resumeTemplates';
import {
  disablePrivateShareForOwner,
  enablePrivateShareForOwner,
  ensureResumeForOwner,
  getPrivateResumeByToken,
  getPublicResumeByIdentifier,
  getPublicResumeBySlug,
  publishPublicResumeForOwner,
  saveResumeForOwner,
  setResumePublicStatus,
  unpublishPublicResumeForOwner,
  createBlankResumeForOwner,
  createResumeForOwnerFromTemplate,
  deleteResumeForOwner,
  duplicateResumeForOwner,
  getResumeSummariesForOwner,
  renameResumeForOwner,
} from '@/lib/resumes';
import { getMongoDb } from '@/lib/mongodb';

async function getCurrentOwnerId() {
  const session = await auth();
  const ownerId = session?.user?.id;

  if (!ownerId) {
    throw new Error('Please log in before saving or publishing your resume.');
  }

  return ownerId;
}

function revalidateResumePaths({
  publicIdentifier,
  privateShareToken,
}: {
  publicIdentifier?: string | null;
  privateShareToken?: string | null;
}) {
  /* revalidatePath('/'); */

  if (publicIdentifier) {
    revalidatePath(`/${publicIdentifier}`);
    revalidatePath(`/resume/${publicIdentifier}`);
  }

  if (privateShareToken) {
    revalidatePath(`/private/${privateShareToken}`);
  }
}

export async function listCurrentUserResumesAction() {
  try {
    const ownerId = await getCurrentOwnerId();

    const resumes = await getResumeSummariesForOwner(ownerId);

    return {
      success: true,
      resumes,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not load resumes.',
      resumes: [],
    };
  }
}

export async function createCurrentUserBlankResumeAction(title?: string) {
  try {
    const ownerId = await getCurrentOwnerId();

    const resume = await createBlankResumeForOwner({
      ownerId,
      title,
    });

    revalidatePath('/resumes');

    return {
      success: true,
      resume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not create resume.',
    };
  }
}

export async function createCurrentUserResumeFromTemplateAction(
  templateKey: string
) {
  try {
    const ownerId = await getCurrentOwnerId();

    const resume = await createResumeForOwnerFromTemplate({
      ownerId,
      templateKey,
    });

    revalidatePath('/resumes');

    return {
      success: true,
      resume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not create resume from template.',
    };
  }
}

export async function duplicateCurrentUserResumeAction(resumeId: string) {
  try {
    const ownerId = await getCurrentOwnerId();

    const resume = await duplicateResumeForOwner({
      ownerId,
      resumeId,
    });

    if (!resume) {
      return {
        success: false,
        error: 'Resume not found.',
      };
    }

    revalidatePath('/resumes');

    return {
      success: true,
      resume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not duplicate resume.',
    };
  }
}

export async function renameCurrentUserResumeAction(
  resumeId: string,
  title: string
) {
  try {
    const ownerId = await getCurrentOwnerId();

    const resume = await renameResumeForOwner({
      ownerId,
      resumeId,
      title,
    });

    if (!resume) {
      return {
        success: false,
        error: 'Resume not found.',
      };
    }

    revalidatePath('/resumes');
    revalidatePath(`/resumes/${resumeId}/edit`);

    return {
      success: true,
      resume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not rename resume.',
    };
  }
}

export async function deleteCurrentUserResumeAction(resumeId: string) {
  try {
    const ownerId = await getCurrentOwnerId();

    await deleteResumeForOwner({
      ownerId,
      resumeId,
    });

    revalidatePath('/resumes');

    return {
      success: true,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not delete resume.',
    };
  }
}

export async function replaceCurrentUserResumeWithTemplateAction(
  templateKey: string
) {
  try {
    const ownerId = await getCurrentOwnerId();

    const templateResume = await createResumeDocumentFromTemplate(templateKey);

    const savedResume = await saveResumeForOwner(ownerId, {
      ...templateResume,
      id: 'local-resume-draft',
    });

    revalidateResumePaths({
      publicIdentifier: savedResume.publicIdentifier,
      privateShareToken: savedResume.privateShareToken,
    });

    return {
      success: true,
      resume: savedResume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not apply template.',
    };
  }
}

export async function loadCurrentUserResumeAction() {
  const ownerId = await getCurrentOwnerId();

  return ensureResumeForOwner(ownerId);
}

export async function saveCurrentUserResumeAction(resume: ResumeDocument) {
  try {
    const ownerId = await getCurrentOwnerId();

    const savedResume = await saveResumeForOwner(ownerId, resume);

    revalidateResumePaths({
      publicIdentifier: savedResume.publicIdentifier,
      privateShareToken: savedResume.privateShareToken,
    });

    return {
      success: true,
      resume: savedResume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not save resume.',
    };
  }
}

export async function enablePrivateShareAction(resumeId: string) {
  try {
    const ownerId = await getCurrentOwnerId();

    const savedResume = await enablePrivateShareForOwner(ownerId, resumeId);

    if (!savedResume) {
      return {
        success: false,
        error: 'Resume not found.',
      };
    }

    revalidateResumePaths({
      publicIdentifier: savedResume.publicIdentifier,
      privateShareToken: savedResume.privateShareToken,
    });

    return {
      success: true,
      resume: savedResume,
      warning:
        'Private links are unlisted and hard to guess, but anyone with the link can view the resume.',
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not enable private sharing.',
    };
  }
}

export async function disablePrivateShareAction(resumeId: string) {
  try {
    const ownerId = await getCurrentOwnerId();

    const savedResume = await disablePrivateShareForOwner(ownerId, resumeId);

    if (!savedResume) {
      return {
        success: false,
        error: 'Resume not found.',
      };
    }

    revalidateResumePaths({
      publicIdentifier: savedResume.publicIdentifier,
      privateShareToken: savedResume.privateShareToken,
    });

    return {
      success: true,
      resume: savedResume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not disable private sharing.',
    };
  }
}

export async function publishPublicResumeAction(
  resumeId: string,
  selection: PublicIdentifierSelection
) {
  try {
    const ownerId = await getCurrentOwnerId();
    
    // 🔒 SECURITY: Override client-provided email/phone with verified profile data
    let secureSelection = selection;
    if (selection.type === 'email' || selection.type === 'phone') {
      const session = await auth();
      if (!session?.user?.id) throw new Error('Not authenticated');
      
      const db = await getMongoDb();
      const user = await db.collection('passwordUsers').findOne({ id: session.user.id });
      
      if (selection.type === 'email') {
        const verifiedEmail = user?.email;
        if (!verifiedEmail) throw new Error('No verified email found on profile.');
        secureSelection = { type: 'email', value: verifiedEmail };
      } else if (selection.type === 'phone') {
        const verifiedPhone = user?.whatsappNumber;
        const isVerified = user?.whatsappVerified;
        if (!isVerified || !verifiedPhone) throw new Error('Phone number is not verified via WhatsApp.');
        secureSelection = { type: 'phone', value: verifiedPhone };
      }
    }

    const savedResume = await publishPublicResumeForOwner({
      ownerId,
      resumeId,
      selection: secureSelection, // Use the secured selection
    });

    if (!savedResume) {
      return {
        success: false,
        error: 'Resume not found.',
      };
    }

    revalidateResumePaths({
      publicIdentifier: savedResume.publicIdentifier,
      privateShareToken: savedResume.privateShareToken,
    });

    return {
      success: true,
      resume: savedResume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not publish public resume.',
    };
  }
}

export async function unpublishPublicResumeAction(resumeId: string) {
  try {
    const ownerId = await getCurrentOwnerId();

    const savedResume = await unpublishPublicResumeForOwner(ownerId, resumeId);

    if (!savedResume) {
      return {
        success: false,
        error: 'Resume not found.',
      };
    }

    revalidateResumePaths({
      publicIdentifier: savedResume.publicIdentifier,
      privateShareToken: savedResume.privateShareToken,
    });

    return {
      success: true,
      resume: savedResume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not unpublish public resume.',
    };
  }
}

export async function setCurrentUserResumePublicStatusAction(
  resumeId: string,
  isPublic: boolean
) {
  try {
    const ownerId = await getCurrentOwnerId();

    const savedResume = await setResumePublicStatus(
      ownerId,
      resumeId,
      isPublic
    );

    if (!savedResume) {
      return {
        success: false,
        error: 'Resume not found.',
      };
    }

    revalidateResumePaths({
      publicIdentifier: savedResume.publicIdentifier,
      privateShareToken: savedResume.privateShareToken,
    });

    return {
      success: true,
      resume: savedResume,
    };
  } catch (error) {
    console.error(error);

    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : 'Could not update public resume status.',
    };
  }
}

export async function loadPublicResumeAction(publicIdentifier: string) {
  return getPublicResumeByIdentifier(publicIdentifier);
}

export async function loadPublicResumeBySlugAction(publicSlug: string) {
  return getPublicResumeBySlug(publicSlug);
}

export async function loadPrivateResumeAction(privateShareToken: string) {
  return getPrivateResumeByToken(privateShareToken);
}