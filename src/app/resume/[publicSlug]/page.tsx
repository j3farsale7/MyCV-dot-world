// src/app/resume/[publicSlug]/page.tsx
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ViewOnlyResumePage from '@/components/PageComponents/ViewOnlyResumePage';
import { getPublicResumeByIdentifier, getPublicResumeBySlug } from '@/lib/resumes';
import type { NameRow } from '@/components/ResumeData/resumeTypes';

type Props = {
  params: Promise<{ publicSlug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { publicSlug } = await params;
  const decodedPublicSlug = decodeURIComponent(publicSlug);
  const resume =
    (await getPublicResumeByIdentifier(decodedPublicSlug)) ??
    (await getPublicResumeBySlug(decodedPublicSlug));

  if (!resume) {
    return {
      title: 'Resume not found',
      robots: { index: false, follow: false },
    };
  }

  // Extract the person's name from the identity section
  const identitySection = resume.sections.find((s) => s.type === 'identity');
  const nameRow = identitySection?.blocks?.[0]?.rows?.find(
    (r) => r.type === 'nameRow'
  ) as NameRow | undefined;

  const personName = nameRow
    ? [nameRow.prefix, nameRow.firstName, nameRow.lastName]
        .filter(Boolean)
        .join(' ')
    : resume.title;

  const publicIdentifier = resume.publicIdentifier || resume.publicSlug;
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
  const url = `${baseUrl}/${publicIdentifier}`;

  return {
    title: `${personName} – Resume`,
    description: `View the professional resume of ${personName}. Built with Resume Builder.`,
    openGraph: {
      title: `${personName} – Resume`,
      description: `View the professional resume of ${personName}.`,
      type: 'profile',
      url,
    },
    twitter: {
      card: 'summary_large_image',
      title: `${personName} – Resume`,
      description: `View the professional resume of ${personName}.`,
    },
    alternates: {
      canonical: url,
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function PublicResumeSlugPage({ params }: Props) {
  const { publicSlug } = await params;
  const decodedPublicSlug = decodeURIComponent(publicSlug);
  const resume =
    (await getPublicResumeByIdentifier(decodedPublicSlug)) ??
    (await getPublicResumeBySlug(decodedPublicSlug));

  if (!resume) {
    notFound();
  }

  // Extract person's name for structured data
  const identitySection = resume.sections.find((s) => s.type === 'identity');
  const nameRow = identitySection?.blocks?.[0]?.rows?.find(
    (r) => r.type === 'nameRow'
  ) as NameRow | undefined;

  const personName = nameRow
    ? [nameRow.prefix, nameRow.firstName, nameRow.lastName]
        .filter(Boolean)
        .join(' ')
    : resume.title;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: personName,
    // Add more fields in the future (jobTitle, url, etc.)
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ViewOnlyResumePage resume={resume} />
    </>
  );
}