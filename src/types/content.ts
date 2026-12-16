// src/types/content.ts
export type DonateCardType = 'crypto' | 'paypal' | 'bank';

export type DonateCard = {
  id: string;
  type: DonateCardType;
  title: string;
  network?: string; // e.g., BEP20, Bitcoin
  walletAddress?: string;
  qrCodeUrl?: string;
  description?: string;
  active: boolean;
};

export type SiteContentDocument = {
  termsMarkdown: string;
  donateCards: DonateCard[];
  updatedAt: string;
};