// src/app/api/export/jpeg/route.ts
import { NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return new NextResponse('JPEG export is currently disabled', { 
    status: 501,
    headers: { 'Content-Type': 'text/plain' }
  });
}

/* // src/app/api/export/jpeg/route.ts
import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { auth } from '@/auth';
import { getResumeForOwner } from '@/lib/resumes';
import { cleanupOldExports } from '@/lib/exportCleanup';
import { resumeToHtml, prepareHtmlForJpeg, prepareResumeForExport } from '@/lib/resumeToHtml';
import { checkRateLimit } from '@/lib/rateLimiter';
import { applySecurityPolicies, launchExportBrowser } from '@/lib/puppeteerSecurity';


export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const ip = req.headers.get('x-forwarded-for') || '127.0.0.1';
  const { allowed } = await checkRateLimit(`export-ip:${ip}`, 20, 60000);
  if (!allowed) {
    return new NextResponse('Too many export requests. Please try again in a minute.', { status: 429 });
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
  const jpegHtml = prepareHtmlForJpeg(html);

  const browser = await launchExportBrowser();
  try {
    const page = await browser.newPage();
    await applySecurityPolicies(page);
    await page.setViewport({ width: A4_WIDTH_PX, height: A4_HEIGHT_PX, deviceScaleFactor: 2 });
    await page.setContent(jpegHtml, { waitUntil: 'load', timeout: 15000 });

    const totalHeight = await page.evaluate(() => document.body.scrollHeight);
    const pageCount = Math.max(1, Math.ceil(totalHeight / A4_HEIGHT_PX));
    const safeTitle = resume.title.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'resume';

    if (pageCount === 1) {
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 90,
        clip: { x: 0, y: 0, width: A4_WIDTH_PX, height: Math.min(A4_HEIGHT_PX, totalHeight) },
      });
      const uint8 = new Uint8Array(screenshot as Uint8Array);
      return new NextResponse(uint8, {
        status: 200,
        headers: {
          'Content-Type': 'image/jpeg',
          'Content-Disposition': `attachment; filename="${encodeURIComponent(safeTitle)}.jpg"`,
        },
      });
    }

    const zip = new JSZip();
    for (let i = 0; i < pageCount; i++) {
      const clipY = i * A4_HEIGHT_PX;
      const clipHeight = Math.min(A4_HEIGHT_PX, totalHeight - clipY);
      const screenshot = await page.screenshot({
        type: 'jpeg',
        quality: 90,
        clip: { x: 0, y: clipY, width: A4_WIDTH_PX, height: clipHeight },
      });
      zip.file(`${safeTitle}-page-${i + 1}.jpg`, screenshot as Uint8Array);
    }

    const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
    const zipUint8 = new Uint8Array(zipBuffer);
    return new NextResponse(zipUint8, {
      status: 200,
      headers: {
        'Content-Type': 'application/zip',
        'Content-Disposition': `attachment; filename="${encodeURIComponent(safeTitle)}.zip"`,
      },
    });
  } finally {
    await browser.close();
  }
} */