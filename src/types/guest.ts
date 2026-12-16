// src/types/guest.ts
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';

export type GuestResumeDocument = ResumeDocument & {
  deviceId: string;
  createdAt: string;
  updatedAt: string;
};

export type GuestResumeSaveResult = {
  success: boolean;
  resumeId?: string;
  error?: string;
};