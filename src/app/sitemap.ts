// src/app/sitemap.ts
import { MetadataRoute } from 'next';
import { getMongoDb } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: new Date(), changeFrequency: 'daily', priority: 1 },
    { url: `${baseUrl}/templates`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.8 },
    { url: `${baseUrl}/onboarding`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.5 },
    { url: `${baseUrl}/faq`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.4 },
    { url: `${baseUrl}/terms`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.2 },
    { url: `${baseUrl}/privacy`, lastModified: new Date(), changeFrequency: 'yearly', priority: 0.2 },
  ];

  try {
    const db = await getMongoDb();
    const resumes = await db
      .collection('resumes')
      .find({ publicShareEnabled: true })
      .project({ publicIdentifier: 1, publicSlug: 1, updatedAt: 1 })
      .toArray();

    // FIX: Filter out invalid resumes FIRST, then map. This prevents `null` 
    // from entering the array and causing TypeScript assignment errors.
    const resumeRoutes: MetadataRoute.Sitemap = resumes
      .filter((r) => r.publicIdentifier || r.publicSlug)
      .map((r) => ({
        url: `${baseUrl}/${r.publicIdentifier || r.publicSlug}`,
        lastModified: new Date(r.updatedAt || Date.now()),
        changeFrequency: 'weekly' as const,
        priority: 0.9,
      }));

    return [...staticRoutes, ...resumeRoutes];
  } catch (error) {
    console.error('[Sitemap] Failed to fetch resumes:', error);
    return staticRoutes;
  }
}