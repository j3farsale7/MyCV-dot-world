// src/app/api/export/docx/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getResumeForOwner } from '@/lib/resumes';
import { cleanupOldExports } from '@/lib/exportCleanup';
import { resumeToHtml, prepareHtmlForDocx, prepareResumeForExport } from '@/lib/resumeToHtml';
import htmlToDocx from 'html-to-docx';
import { checkRateLimit } from '@/lib/rateLimiter';
import { verifyTurnstileToken } from '@/lib/turnstile';
import {
  getDownloadCount,
  incrementDownloadCount,
} from '@/lib/captchaTracking';
import { getClientIp } from '@/lib/getClientIp';


export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const DAILY_FREE_DOWNLOADS = 3;

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  // RATE LIMIT CHECK
/*   const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1'; */
  const ip = await getClientIp(req);  
  const { allowed } = await checkRateLimit(`export-ip:${ip}`, 20, 60000);
  if (!allowed) {
    return new NextResponse(
      'Too many export requests. Please try again in a minute.',
      { status: 429 }
    );
  }

  // ── DAILY DOWNLOAD LIMIT CHECK ──
  const downloadIdentifier = `user:${session.user.id}`;
  const downloadCount = await getDownloadCount(downloadIdentifier);

  if (downloadCount >= DAILY_FREE_DOWNLOADS) {
    const turnstileToken = req.headers.get('X-Turnstile-Token');
    if (!turnstileToken) {
      return NextResponse.json(
        {
          challengeRequired: true,
          purpose: `You've used your ${DAILY_FREE_DOWNLOADS} free DOCX downloads today. Please verify to continue.`,
        },
        { status: 403 }
      );
    }
    const captchaValid = await verifyTurnstileToken(turnstileToken, ip);
    if (!captchaValid) {
      return NextResponse.json(
        { error: 'CAPTCHA verification failed. Please try again.' },
        { status: 403 }
      );
    }
  }

  const url = new URL(req.url);
  const resumeId = url.searchParams.get('resumeId');
  if (!resumeId) {
    return new NextResponse('Missing resumeId', { status: 400 });
  }

  cleanupOldExports();

  const resume = await getResumeForOwner(session.user.id, resumeId);
  if (!resume) {
    return new NextResponse('Resume not found', { status: 404 });
  }

  const html = resumeToHtml(await prepareResumeForExport(resume));
  const docxHtml = prepareHtmlForDocx(html);
  console.log('DOCX HTML START:', docxHtml.substring(0, 60000));
  // Segoe UI matches the website's SF Pro / system font stack on Windows/Word.
  // fontSize 20 = 10 pt in half-points (matches the 13 px body text on screen).
  const docxResult = await htmlToDocx(docxHtml, null, {
    font: 'Segoe UI',
    fontSize: 20,
  });
  console.log('DOCX HTML STARTEnd:', docxHtml.substring(0, 60000));
  let buffer: Buffer;
  if (docxResult instanceof Blob) {
    const arrayBuffer = await docxResult.arrayBuffer();
    buffer = Buffer.from(arrayBuffer);
  } else {
    buffer = Buffer.from(docxResult as ArrayBuffer);
  }

  // Increment download counter AFTER successful generation
  await incrementDownloadCount(downloadIdentifier);

  const uint8Array = new Uint8Array(buffer);

  return new NextResponse(uint8Array, {
    status: 200,
    headers: {
      'Content-Type':
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${encodeURIComponent(
        resume.title
      )}.docx"`,
    },
  });
}