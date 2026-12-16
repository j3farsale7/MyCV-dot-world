// src/app/api/guest/export/route.ts
import { NextRequest, NextResponse } from 'next/server';
import JSZip from 'jszip';
import { resumeToHtml, prepareHtmlForJpeg, prepareHtmlForDocx, prepareResumeForExport } from '@/lib/resumeToHtml';
import type { ResumeDocument } from '@/components/ResumeData/resumeTypes';
import { verifyTurnstileToken } from '@/lib/turnstile';
import { getDownloadCount, incrementDownloadCount } from '@/lib/captchaTracking';
import { applySecurityPolicies, launchExportBrowser } from '@/lib/puppeteerSecurity';
import { getClientIp } from '@/lib/getClientIp';

export const runtime = 'nodejs';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const DAILY_FREE_DOWNLOADS = 3;
const MAX_RESUME_JSON_SIZE = 512 * 1024; // 512 KB

function getContentTypeHeader(format: string): string {
  switch (format) {
    case 'pdf': return 'application/pdf';
    case 'docx': return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'jpeg': return 'image/jpeg';
    default: return 'application/octet-stream';
  }
}

function getFilename(resume: ResumeDocument, format: string): string {
  const baseName = resume.title?.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'resume';
  const ext = format === 'jpeg' ? 'jpg' : format;
  return `${baseName}.${ext}`;
}

/* function getClientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    '127.0.0.1'
  );
} */

function validateResumeStructure(resume: unknown): resume is ResumeDocument {
  if (!resume || typeof resume !== 'object') return false;
  const r = resume as Record<string, unknown>;
  if (typeof r.title !== 'string') return false;
  if (!Array.isArray(r.sections)) return false;
  if (r.sections.length > 50) return false; // Max 50 sections
  for (const section of r.sections) {
    if (!section || typeof section !== 'object') return false;
    const s = section as Record<string, unknown>;
    if (!Array.isArray(s.blocks)) return false;
    if (s.blocks.length > 50) return false; // Max 50 blocks per section
  }
  return true;
}

export async function POST(req: NextRequest) {
  try {
    // Check content length header first
    const contentLength = parseInt(req.headers.get('content-length') || '0', 10);
    if (contentLength > MAX_RESUME_JSON_SIZE) {
      return new NextResponse('Request too large', { status: 413 });
    }

    const rawBody = await req.text();
    if (rawBody.length > MAX_RESUME_JSON_SIZE) {
      return new NextResponse('Request too large', { status: 413 });
    }

    let body: { resume?: ResumeDocument; format?: string };
    try {
      body = JSON.parse(rawBody);
    } catch {
      return new NextResponse('Invalid JSON', { status: 400 });
    }

    const { resume, format } = body;

    if (!resume || !format) {
      return new NextResponse('Missing resume or format', { status: 400 });
    }

    if (!validateResumeStructure(resume)) {
      return new NextResponse('Invalid resume structure', { status: 400 });
    }

    if (!['pdf', 'docx', 'jpeg'].includes(format)) {
      return new NextResponse('Unsupported format', { status: 400 });
    }

    /* const ip = getClientIp(req); */
    const ip = await getClientIp(req);
    const downloadIdentifier = `guest:${ip}`;
    const downloadCount = await getDownloadCount(downloadIdentifier);

    if (downloadCount >= DAILY_FREE_DOWNLOADS) {
      const turnstileToken = req.headers.get('X-Turnstile-Token');
      if (!turnstileToken) {
        return NextResponse.json(
          { challengeRequired: true, purpose: `You've used your ${DAILY_FREE_DOWNLOADS} free downloads today. Please verify to continue.` },
          { status: 403 }
        );
      }
      const captchaValid = await verifyTurnstileToken(turnstileToken, ip);
      if (!captchaValid) {
        return NextResponse.json({ error: 'CAPTCHA verification failed. Please try again.' }, { status: 403 });
      }
    }

    // FIX: Call prepareResumeForExport to convert local /uploads/photos/... paths 
    // into embedded base64 Data URIs so Puppeteer and html-to-docx can render them.
    const html = resumeToHtml(await prepareResumeForExport(resume));
    const filename = getFilename(resume, format);

    if (format === 'jpeg') {
      const jpegHtml = prepareHtmlForJpeg(html);
      const browser = await launchExportBrowser();
      try {
        const page = await browser.newPage();
        await applySecurityPolicies(page);
        await page.setViewport({ width: A4_WIDTH_PX, height: A4_HEIGHT_PX, deviceScaleFactor: 2 });
        await page.setContent(jpegHtml, { waitUntil: 'load', timeout: 15000 });

        const totalHeight = await page.evaluate(() => document.body.scrollHeight);
        const pageCount = Math.max(1, Math.ceil(totalHeight / A4_HEIGHT_PX));

        if (pageCount === 1) {
          const screenshot = await page.screenshot({
            type: 'jpeg',
            quality: 90,
            clip: { x: 0, y: 0, width: A4_WIDTH_PX, height: Math.min(A4_HEIGHT_PX, totalHeight) },
          });
          await incrementDownloadCount(downloadIdentifier);
          return new NextResponse(new Uint8Array(screenshot as Uint8Array), {
            status: 200,
            headers: { 'Content-Type': 'image/jpeg', 'Content-Disposition': `attachment; filename="${filename}"` },
          });
        }

        const zip = new JSZip();
        const baseName = filename.replace(/\.jpg$/, '');
        for (let i = 0; i < pageCount; i++) {
          const clipY = i * A4_HEIGHT_PX;
          const clipHeight = Math.min(A4_HEIGHT_PX, totalHeight - clipY);
          const screenshot = await page.screenshot({
            type: 'jpeg',
            quality: 90,
            clip: { x: 0, y: clipY, width: A4_WIDTH_PX, height: clipHeight },
          });
          zip.file(`${baseName}-page-${i + 1}.jpg`, screenshot);
        }
        await incrementDownloadCount(downloadIdentifier);
        const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
        const zipFilename = filename.replace(/\.jpg$/, '.zip');
        return new NextResponse(new Uint8Array(zipBuffer), {
          status: 200,
          headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="${zipFilename}"` },
        });
      } finally {
        await browser.close();
      }
    }

    if (format === 'pdf') {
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
        return new NextResponse(new Uint8Array(pdfBuffer as Uint8Array), {
          status: 200,
          headers: { 'Content-Type': getContentTypeHeader(format), 'Content-Disposition': `attachment; filename="${filename}"` },
        });
      } finally {
        await browser.close();
      }
    }

    if (format === 'docx') {
      const docxHtml = prepareHtmlForDocx(html);
      const htmlToDocx = await import('html-to-docx');
      const docxResult = await htmlToDocx.default(docxHtml, null, { font: 'Segoe UI', fontSize: 20 });
      await incrementDownloadCount(downloadIdentifier);

      if (docxResult instanceof Blob) {
        const arrayBuffer = await docxResult.arrayBuffer();
        return new NextResponse(arrayBuffer, {
          status: 200,
          headers: { 'Content-Type': getContentTypeHeader(format), 'Content-Disposition': `attachment; filename="${filename}"` },
        });
      } else if (docxResult instanceof ArrayBuffer) {
        return new NextResponse(docxResult, {
          status: 200,
          headers: { 'Content-Type': getContentTypeHeader(format), 'Content-Disposition': `attachment; filename="${filename}"` },
        });
      } else {
        const uint8 = new Uint8Array(docxResult as Uint8Array);
        return new NextResponse(uint8, {
          status: 200,
          headers: { 'Content-Type': getContentTypeHeader(format), 'Content-Disposition': `attachment; filename="${filename}"` },
        });
      }
    }

    return new NextResponse('Unsupported format', { status: 400 });
  } catch (error) {
    console.error('Guest export error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}