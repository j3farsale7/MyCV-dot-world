// src/lib/siteContent.ts
import { getMongoDb } from './mongodb';
import type { Collection, ObjectId } from 'mongodb';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';

export type DonateCardNetwork = 'BTC' | 'ETH' | 'BEP20' | 'USDT' | 'SOL' | 'Other';

export type DonateCard = {
  _id?: ObjectId;
  id: string;
  title: string;
  network: DonateCardNetwork;
  walletAddress: string;
  qrCodeUrl?: string;
  description?: string;
  active: boolean;
  createdAt?: string;
};

export type SiteContent = {
  _id?: ObjectId;
  termsMarkdown: string;
  privacyMarkdown: string;
  faqMarkdown: string;        // ← ADD THIS
  donateCards: DonateCard[];
  defaultResume: ResumeDocument | null;
  updatedAt: string;
};
const COLLECTION_NAME = 'siteContent';

async function getCollection(): Promise<Collection<SiteContent>> {
  const db = await getMongoDb();
  return db.collection<SiteContent>(COLLECTION_NAME);
}

const DEFAULT_PRIVACY_MARKDOWN = '# Privacy Policy\nThe operator of this instance has not supplied a privacy policy.';

const DEFAULT_TERMS_MARKDOWN = '# Terms of Use\nThe operator of this instance has not supplied terms of use.';

const DEFAULT_FAQ_MARKDOWN = `# Frequently Asked Questions

To be filled later by Mr. admin`;

export async function getSiteContent(): Promise<SiteContent> {
  const col = await getCollection();
  const doc = await col.findOne({});
  if (!doc) {
    return {
      termsMarkdown: DEFAULT_TERMS_MARKDOWN,
      privacyMarkdown: DEFAULT_PRIVACY_MARKDOWN,
      faqMarkdown: DEFAULT_FAQ_MARKDOWN,
      donateCards: [],
      defaultResume: null,
      updatedAt: new Date().toISOString(),
    };
  }
  // Backfill legacy documents
  if (!doc.termsMarkdown || doc.termsMarkdown.includes('Please add your terms here')) {
    doc.termsMarkdown = DEFAULT_TERMS_MARKDOWN;
  }
  if (!doc.privacyMarkdown) {
    doc.privacyMarkdown = DEFAULT_PRIVACY_MARKDOWN;
  }
  if (!doc.faqMarkdown) {
    doc.faqMarkdown = DEFAULT_FAQ_MARKDOWN;
  }
  return {
    ...doc,
    defaultResume: doc.defaultResume ?? null,
  };
}

export async function updateTermsMarkdown(markdown: string) {
  const col = await getCollection();
  await col.updateOne(
    {},
    { $set: { termsMarkdown: markdown, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
}

export async function getDefaultResumeFromDb(): Promise<ResumeDocument | null> {
  const content = await getSiteContent();
  return content.defaultResume;
}

export async function updateDefaultResumeInDb(resume: ResumeDocument): Promise<void> {
  const col = await getCollection();
  await col.updateOne(
    {},
    { $set: { defaultResume: resume, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
}

export async function clearDefaultResumeInDb(): Promise<void> {
  const col = await getCollection();
  await col.updateOne(
    {},
    { $set: { defaultResume: null, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
}

export async function updatePrivacyMarkdown(markdown: string) {
  const col = await getCollection();
  await col.updateOne(
    {},
    { $set: { privacyMarkdown: markdown, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
}

export async function updateDonateCards(cards: Omit<DonateCard, 'createdAt'>[]) {
  const col = await getCollection();
  await col.updateOne(
    {},
    { $set: { donateCards: cards, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
}

export async function updateFaqMarkdown(markdown: string) {
  const col = await getCollection();
  await col.updateOne(
    {},
    { $set: { faqMarkdown: markdown, updatedAt: new Date().toISOString() } },
    { upsert: true }
  );
}
