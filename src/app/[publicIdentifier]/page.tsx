// src/app/[publicIdentifier]/page.tsx
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ViewOnlyResumePage from '@/components/PageComponents/ViewOnlyResumePage';
import AppShell from '@/components/AppShell/AppShell';
import {
  isReservedPublicIdentifier,
  normalizePublicIdentifierForLookup,
} from '@/lib/shareIdentifiers';
import { getPublicResumeByIdentifier } from '@/lib/resumes';
import { resolveCustomLink } from '@/lib/customLinks';
import type { ResumeDocument, NameRow } from '@/components/ResumeData/resumeTypes';
import { getMongoDb } from '@/lib/mongodb';

type Props = {
  params: Promise<{ publicIdentifier: string }>;
};

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { publicIdentifier } = await params;
  let normalizedIdentifier: string;
  try {
    normalizedIdentifier = normalizePublicIdentifierForLookup(publicIdentifier);
  } catch {
    return { title: 'Resume not found', robots: { index: false, follow: false } };
  }

  if (isReservedPublicIdentifier(normalizedIdentifier)) {
    return { title: 'Resume not found', robots: { index: false, follow: false } };
  }

  const resumeIdFromCustomLink = await resolveCustomLink(normalizedIdentifier);
  let resume: ResumeDocument | null = null;

  if (resumeIdFromCustomLink) {
    const db = await getMongoDb();
    // Cast the raw MongoDB document to our known ResumeDocument shape
    const resumeDoc = await db.collection('resumes').findOne({ 
      id: resumeIdFromCustomLink, 
      publicShareEnabled: true 
    }) as ResumeDocument | null;
    
    if (resumeDoc) {
      resume = {
        id: resumeDoc.id,
        title: resumeDoc.title,
        schemaVersion: resumeDoc.schemaVersion,
        sections: resumeDoc.sections,
      };
    }
  } else {
    resume = await getPublicResumeByIdentifier(normalizedIdentifier);
  }

  if (!resume) {
    return { title: 'Resume not found', robots: { index: false, follow: false } };
  }

  // TypeScript now correctly infers 's' as ResumeSection and 'r' as ResumeRow
  const identitySection = resume.sections.find((s) => s.type === 'identity');
  const nameRow = identitySection?.blocks?.[0]?.rows?.find((r) => r.type === 'nameRow') as NameRow | undefined;
  const personName = nameRow ? [nameRow.prefix, nameRow.firstName, nameRow.lastName].filter(Boolean).join(' ') : resume.title;
  
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const url = `${baseUrl}/${normalizedIdentifier}`;

  return {
    title: `${personName} – Resume`,
    description: `View the professional resume of ${personName}. Built with Resume Builder.`,
    openGraph: {
      title: `${personName} – Resume`,
      description: `View the professional resume of ${personName}.`,
      type: 'profile',
      url,
    },
    twitter: { card: 'summary_large_image', title: `${personName} – Resume`, description: `View the professional resume of ${personName}.` },
    alternates: { canonical: url },
    robots: { index: true, follow: true },
  };
}

export default async function PublicIdentifierResumePage({ params }: Props) {
  const { publicIdentifier } = await params;
  let normalizedIdentifier: string;
  try {
    normalizedIdentifier = normalizePublicIdentifierForLookup(publicIdentifier);
  } catch {
    notFound();
  }

  if (isReservedPublicIdentifier(normalizedIdentifier)) {
    notFound();
  }

  const resumeIdFromCustomLink = await resolveCustomLink(normalizedIdentifier);
  let resume: ResumeDocument | null = null;

  if (resumeIdFromCustomLink) {
    const db = await getMongoDb();
    const resumeDoc = await db.collection('resumes').findOne({ 
      id: resumeIdFromCustomLink, 
      publicShareEnabled: true 
    }) as ResumeDocument | null;
    
    if (resumeDoc) {
      resume = {
        id: resumeDoc.id,
        title: resumeDoc.title,
        schemaVersion: resumeDoc.schemaVersion,
        sections: resumeDoc.sections,
      };
    }
  } else {
    resume = await getPublicResumeByIdentifier(normalizedIdentifier);
  }

  if (!resume) {
    notFound();
  }

  return (
    <AppShell>
      <ViewOnlyResumePage resume={resume} />
    </AppShell>
  );
}