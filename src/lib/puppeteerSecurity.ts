// src/lib/puppeteerSecurity.ts
import puppeteer, { type Page, type HTTPRequest } from 'puppeteer-core';
import { isIP } from 'net';

const BLOCKED_IP_RANGES = [
  /^127\./,
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^169\.254\./,
  /^0\./,
  /^::1$/,
  /^fc00:/i,
  /^fd/i,
  /^fe80:/i,
  /^localhost$/i,
  /^metadata\.google/i,
  /^169\.254\.169\.254$/,
];

function isPrivateHostname(hostname: string): boolean {
  if (!hostname) return true;
  if (isIP(hostname)) {
    return BLOCKED_IP_RANGES.some((re) => re.test(hostname));
  }
  const lower = hostname.toLowerCase();
  if (lower === 'localhost' || lower.endsWith('.local') || lower.endsWith('.internal')) {
    return true;
  }
  if (lower.includes('metadata') || lower.includes('169.254.169.254')) {
    return true;
  }
  return false;
}

export async function applySecurityPolicies(page: Page): Promise<void> {
  // Disable JavaScript execution in rendered resumes (prevents XSS in PDF/JPEG)
  await page.setJavaScriptEnabled(false);

  // Block requests to internal/private networks (SSRF protection)
  await page.setRequestInterception(true);
  page.on('request', (req: HTTPRequest) => {
    try {
      const url = new URL(req.url());
      if (url.protocol === 'data:' && req.resourceType() === 'image') {
        req.continue();
        return;
      }
      if (isPrivateHostname(url.hostname)) {
        req.abort('blockedbyclient');
        return;
      }
      // Only allow safe protocols
      if (!['http:', 'https:'].includes(url.protocol)) {
        req.abort('blockedbyclient');
        return;
      }
      req.continue();
    } catch {
      req.abort('blockedbyclient');
    }
  });
}

const PUPPETEER_LAUNCH_ARGS: string[] = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-accelerated-2d-canvas',
  '--disable-gpu',
  '--no-zygote',
  '--disable-features=IsolateOrigins,site-per-process',
  '--disable-background-networking',
  '--disable-default-apps',
  '--disable-extensions',
  '--disable-sync',
  '--disable-translate',
  '--mute-audio',
  '--no-first-run',
  '--hide-scrollbars',
];
export async function launchExportBrowser() {
  if (process.env.VERCEL === '1') {
    const { default: chromium } = await import('@sparticuz/chromium');
    return puppeteer.launch({
      executablePath: await chromium.executablePath(),
      headless: 'shell',
      args: [...PUPPETEER_LAUNCH_ARGS, '--single-process'],
    });
  }
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
  return puppeteer.launch({
    ...(executablePath ? { executablePath } : { channel: 'chrome' as const }),
    headless: true,
    args: process.platform === 'linux' ? PUPPETEER_LAUNCH_ARGS : [],
  });
}
