// src/types/admin.ts
export type InquiryStatus = 'open' | 'closed' | 'archived';

export type InquiryDocument = {
  id: string;
  userId?: string;
  deviceId?: string;
  email: string;
  subject: string;
  message: string;
  logs?: string[];
  status: InquiryStatus;
  createdAt: string;
  updatedAt: string;
};

export type AlertType = 'rate-limit' | 'auth-burst' | 'export-spam';

export type AlertDocument = {
  id: string;
  type: AlertType;
  ip?: string;
  email?: string;
  message: string;
  timestamp: string;
  resolved: boolean;
};

export type CustomPublicLink = {
  id: string;
  slug: string;
  resumeId: string;
  createdById: string;
  createdAt: string;
};