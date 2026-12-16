// src/app/layout.tsx
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ResumeSidebarProvider } from '@/contexts/ResumeSidebarContext';
import { TurnstileProvider } from '@/contexts/TurnstileContext';
import { ProgressProvider } from '@/contexts/ProgressContext';
import { BroadcastProvider } from '@/contexts/BroadcastContext';
import MobileViewportLock from '@/components/MobileViewportLock';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: {
    default: 'Resume Builder – Free Resume Builder',
    template: '%s | Resume Builder',
  },
  description: 'Build a professional, ATS‑friendly resume in minutes. Free, no sign‑up required. Share a public link or download as PDF.',
  openGraph: {
    type: 'website',
    siteName: 'Resume Builder',
    title: 'Resume Builder – Free Resume Builder',
    description: 'Build a professional, ATS‑friendly resume in minutes. Free, no sign‑up required.',
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Resume Builder – Free Resume Builder',
    description: 'Build a professional, ATS‑friendly resume in minutes.',
  },
};

/* export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false, // This locks the webpage zoom
}; */

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <MobileViewportLock />
        <ThemeProvider>
          <ProgressProvider>
            <TurnstileProvider>
              <ResumeSidebarProvider>
                <BroadcastProvider>
                  {children}
                </BroadcastProvider>
              </ResumeSidebarProvider>
            </TurnstileProvider>
          </ProgressProvider>
        </ThemeProvider>
        <MobileViewportLock />
      </body>
    </html>
  );
}