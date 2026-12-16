// src/app/api/export/pdf/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { getResumeForOwner } from '@/lib/resumes';
import { cleanupOldExports } from '@/lib/exportCleanup';
import { checkRateLimit } from '@/lib/rateLimiter';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { getDownloadCount, incrementDownloadCount } from '@/lib/captchaTracking';
import { applySecurityPolicies, launchExportBrowser } from '@/lib/puppeteerSecurity';
import { resumeToHtml, prepareResumeForExport } from '@/lib/resumeToHtml';
import { getClientIp } from '@/lib/getClientIp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';



const DAILY_FREE_DOWNLOADS = 3;

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

/*   const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1'; */

  const ip = await getClientIp(req);
  
  const { allowed } = await checkRateLimit(`export-ip:${ip}`, 20, 60000);
  if (!allowed) {
    return new NextResponse('Too many export requests. Please try again in a minute.', { status: 429 });
  }

  const downloadIdentifier = `user:${session.user.id}`;
  const downloadCount = await getDownloadCount(downloadIdentifier);
  if (downloadCount >= DAILY_FREE_DOWNLOADS) {
    const turnstileToken = req.headers.get('X-Turnstile-Token');
    if (!turnstileToken) {
      return NextResponse.json(
        { challengeRequired: true, purpose: `You've used your ${DAILY_FREE_DOWNLOADS} free PDF downloads today. Please verify to continue.` },
        { status: 403 }
      );
    }
    const captchaValid = await verifyTurnstileToken(turnstileToken, ip);
    if (!captchaValid) {
      return NextResponse.json({ error: 'CAPTCHA verification failed. Please try again.' }, { status: 403 });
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
  const browser = await launchExportBrowser();

  try {
    const page = await browser.newPage();
    await applySecurityPolicies(page);
    await page.setContent(html, { waitUntil: 'load', timeout: 15000 });
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: '0mm', right: '0mm', bottom: '0mm', left: '0mm' },
    });
    await incrementDownloadCount(downloadIdentifier);
    const buffer = Buffer.from(pdfBuffer);
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(resume.title)}.pdf"`,
      },
    });
  } finally {
    await browser.close();
  }
}