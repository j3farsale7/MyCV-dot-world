// src/proxy.ts
import { NextResponse, type NextRequest } from 'next/server';
import fs from 'fs';
import path from 'path';
import { isIpBlocked, isEmailBlocked, isUserBlocked } from '@/lib/blocklist';
import { trackRequest } from '@/lib/sessionTracker';
import { checkRateLimit } from '@/lib/rateLimiter';
import { auth } from '@/auth';
import { blockIp } from '@/lib/ipBlocklist';
import { getClientIp } from '@/lib/getClientIp';


const LOG_DIR = path.join(process.cwd(), 'logs');
const LOG_FILE = path.join(LOG_DIR, 'access.log');

function isSearchEngineBot(userAgent: string | null): boolean {
  if (!userAgent) return false;
  const ua = userAgent.toLowerCase();
  const botPatterns = [
    'googlebot',
    'bingbot',
    'slurp',        // Yahoo
    'duckduckbot',
    'baiduspider',
    'yandexbot',
    'facebot',      // Facebook
    'ia_archiver',  // Alexa
    'applebot',
    'petalbot',
    'linkedinbot',
    'twitterbot',
    'semrushbot',   // SEO tools
    'ahrefsbot',    // SEO tools
  ];
  return botPatterns.some((pattern) => ua.includes(pattern));
}

function ensureLogDir() {
  try {
    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
  } catch {
    // ignore
  }
}

function logAccess(
  method: string,
  pathname: string,
  status: number,
  duration: number,
  ip: string
) {
  if (process.env.VERCEL === '1') {
    // Paths can include verification tokens and private resume identifiers.
    console.info('[AccessLog]', method, status, duration);
    return;
  }
  try {
    ensureLogDir();
    const timestamp = new Date().toISOString();
    const logLine = `${timestamp} - ${method} ${pathname} ${status} in ${duration}ms IP: ${ip}\n`;
    fs.appendFileSync(LOG_FILE, logLine, 'utf8');
    console.log(
      `[AccessLog] ${method} ${pathname} ${status} in ${duration}ms IP: ${ip}`
    );
  } catch {
    console.log(
      `[AccessLog] ${method} ${pathname} ${status} in ${duration}ms IP: ${ip}`
    );
  }
}

/* function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp;
  return '127.0.0.1';
} */

const protectedPathPrefixes = ['/resumes', '/settings', '/admin'];
const authPagePath = '/login';

// Kept only for destroying cookies on forced logout
const sessionCookieNames = [
  'authjs.session-token',
  '__Secure-authjs.session-token',
  'next-auth.session-token',
  '__Secure-next-auth.session-token',
];

// ── Rate Limit Configuration ──
// 60 page requests per minute per IP before triggering the CAPTCHA challenge.
const PAGE_RATE_LIMIT = 120;
const PAGE_RATE_WINDOW_MS = 60_000;

// 30 resume views per hour per IP before triggering the CAPTCHA challenge.
// This is generous enough for legitimate recruiters/reviewers, but stops scrapers.
const RESUME_VIEW_RATE_LIMIT = 30;
const RESUME_VIEW_RATE_WINDOW_MS = 60 * 60 * 1000;

// Paths that must NEVER trigger the page rate limit challenge.
const RATE_LIMIT_EXACT_EXEMPT = new Set([
  '/challenge',
  '/login',
  '/signup',
  '/forgot-password',
  '/check-email',
]);

// Known single-segment app routes that are NOT public resume identifiers.
// Any single-segment path not in this set is treated as a public resume view.
const APP_SINGLE_SEGMENT_ROUTES = new Set([
  // Auth & account
  'login',
  'signup',
  'settings',
  'resumes',
  'check-email',
  'forgot-password',
  // Onboarding & discovery
  'onboarding',
  'templates',
  // Static info pages
  'donate',
  'faq',
  'terms',
  'privacy',
  // Admin
  'admin',
  // Reserved identifiers from src/lib/shareIdentifiers.ts
  'api',
  'app',
  'auth',
  'blog',
  'contact',
  'dashboard',
  'docs',
  'help',
  'home',
  'logout',
  'me',
  'pricing',
  'public',
  'register',
  'resume',
  'private',
  'signin',
  'signout',
  'support',
  'u',
  'user',
  'users',
  // Our challenge page
  'challenge',
]);

// Known malicious bot scanner paths that don't exist in Next.js
const BOT_SCANNER_PATTERNS = [
  /\.php$/i,           // WordPress/Laravel scanners
  /\.env/i,            // Environment file stealers
  /wp-admin/i,         // WordPress admin scanners
  /wp-content/i,
  /wp-includes/i,
  /xmlrpc\.php/i,
  /\.git/i,            // Git directory stealers
  /actuator/i,         // Spring Boot scanners
  /console/i,          // Debug console scanners
  /solr/i,             // Apache Solr scanners
  /cgi-bin/i,
  /\.aws/i,            // AWS credential stealers
  /config\.json/i,
  /telescope/i,        // Laravel Telescope
  /vendor/i,           // PHP composer directories
];

function isBotScannerPath(pathname: string): boolean {
  return BOT_SCANNER_PATTERNS.some((pattern) => pattern.test(pathname));
}

function isProtectedPath(pathname: string) {
  return protectedPathPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isPageRateLimitExempt(pathname: string): boolean {
  if (RATE_LIMIT_EXACT_EXEMPT.has(pathname)) return true;
  if (pathname.startsWith('/reset-password/')) return true;
  if (pathname.startsWith('/verify-email/')) return true;
  return false;
}

/**
 * Detects whether a pathname is a resume view (public or private).
 * Used to apply stricter per-IP rate limits that prevent data scraping.
 *
 * Matches:
 *   - /private/[token]           → private share link
 *   - /resume/[slug]             → public resume via slug prefix
 *   - /[identifier]              → public resume via bare identifier
 *     (excludes known single-segment app routes)
 */
function isResumeViewPath(pathname: string): boolean {
  // Private resume share link
  if (pathname.startsWith('/private/')) {
    // Must have something after /private/
    return pathname.length > '/private/'.length;
  }

  // Public resume via /resume/ prefix
  if (pathname.startsWith('/resume/')) {
    return pathname.length > '/resume/'.length;
  }

  // Single-segment path: could be a public identifier like /alex-1234
  if (pathname.startsWith('/') && !pathname.slice(1).includes('/')) {
    const segment = pathname.slice(1);
    if (!segment) return false;

    // Exclude known app routes
    if (APP_SINGLE_SEGMENT_ROUTES.has(segment.toLowerCase())) return false;

    // Public identifiers may start with + (phone), @ (email-ish), or be
    // alphanumeric with hyphens/underscores/dots. Be permissive here —
    // the page component will 404 invalid identifiers anyway.
    return /^[a-zA-Z0-9+_@.\-]+$/.test(segment);
  }

  return false;
}

function createLoginRedirect(request: NextRequest, error?: string) {
  const loginUrl = new URL(authPagePath, request.url);
  if (error) {
    loginUrl.searchParams.set('error', error);
  } else {
    loginUrl.searchParams.set(
      'callbackUrl',
      `${request.nextUrl.pathname}${request.nextUrl.search}`
    );
  }

  const response = NextResponse.redirect(loginUrl);

  // Destroy all session cookies to force sign-out
  for (const cookieName of sessionCookieNames) {
    response.cookies.set(cookieName, '', {
      maxAge: 0,
      path: '/',
      httpOnly: true,
      secure: request.nextUrl.protocol === 'https:',
      sameSite: 'lax',
    });
  }

  return response;
}

function createIpBlockedResponse() {
  const body = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Access Denied</title>
<style>
body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #f5f5f7; color: #1d1d1f; }
.card { text-align: center; padding: 48px; border-radius: 18px; background: white; box-shadow: 0 8px 24px rgba(0,0,0,0.08); max-width: 480px; }
h1 { margin: 0 0 12px; font-size: 24px; color: #ff3b30; }
p { margin: 0; color: #6e6e73; line-height: 1.5; }
</style>
</head>
<body>
<div class="card">
<h1>⛔ Access Denied</h1>
<p>Your IP address has been blocked from accessing this service.</p>
</div>
</body>
</html>`;

  return new NextResponse(body, {
    status: 403,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function createChallengeRedirect(request: NextRequest) {
  const challengeUrl = new URL('/challenge', request.url);
  const nextPath = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  challengeUrl.searchParams.set('next', nextPath);
  return NextResponse.redirect(challengeUrl);
}


export async function proxy(request: NextRequest) {
  const start = performance.now();
  const { pathname } = request.nextUrl;
  const method = request.method;
  const clientIp = await getClientIp(request);
  const userAgent = request.headers.get('user-agent') || 'Unknown';
  const isBot = isSearchEngineBot(userAgent);

  // Cloudflare injects this header automatically (e.g., "US", "GB", "DE")
  const cfCountry = request.headers.get('cf-ipcountry');

  // Pass pathname to Server Components so layouts can know the current route
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-pathname', pathname);

  let response: NextResponse;
  let userEmail: string | null = null;
  let userId: string | null = null;

  try {
    // ── 1. IP BLOCK CHECK ──
    let ipBlocked = false;
  try {
    // ── 1. IP BLOCK CHECK ──
    let ipBlocked = false;
    try {
      ipBlocked = await isIpBlocked(clientIp);
    } catch {
      ipBlocked = false;
    }

    // Detect if the visitor is a known search engine crawler
    const isBot = isSearchEngineBot(userAgent);

    if (ipBlocked) {
      response = createIpBlockedResponse();
    } 
    // ── 1b. BOT SCANNER CHECK (Auto-Ban & Instant 404) ──
    else if (isBotScannerPath(pathname)) {
      // 🚨 AUTO-BAN: Instantly add this IP to the Admin Dashboard blocklist
      try {
        await blockIp(clientIp, 'Automated vulnerability scanner (probed .env/php/wp-admin)');
      } catch (err) {
        console.error('[Proxy] Failed to auto-block scanner IP:', err);
      }

      // Return 404 instead of 403. This is a "stealth ban" technique:
      // The bot thinks the file just doesn't exist, but they are actually banned.
      // Their NEXT request will hit the ipBlocked check at the top and get a 403.
      response = new NextResponse('Not Found', { 
        status: 404,
        headers: { 'Content-Type': 'text/plain' }
      });
    } 
    else {
      // ── 2. RATE LIMIT CHECKS (applied only to GET requests) ──
      const hasClearedCookie =
        request.cookies.get('cf_cleared')?.value === 'verified';

      // Bypass rate limits for known search engine bots (!isBot)
      if (method === 'GET' && !hasClearedCookie && !isBot) {
        
        // 2a. Resume view rate limit (anti-scraping) — stricter, per hour
        if (isResumeViewPath(pathname)) {
          try {
            const resumeLimit = await checkRateLimit(
              `resume-view:${clientIp}`,
              RESUME_VIEW_RATE_LIMIT,
              RESUME_VIEW_RATE_WINDOW_MS
            );
            if (!resumeLimit.allowed) {
              response = createChallengeRedirect(request);
              const duration = Math.round(performance.now() - start);
              const status = response.status || 302;
              logAccess(method, pathname, status, duration, clientIp);
              trackRequest({
                ip: clientIp, method, path: pathname, statusCode: status, duration,
                userEmail, userId, userAgent, cfCountry,
              }).catch(() => {});
              return response;
            }
          } catch {
            // Fail-open if rate limiter errors
          }
        }
        // 2b. General page rate limit — looser, per minute, exempts auth/challenge pages
        else if (!isPageRateLimitExempt(pathname)) {
          try {
            const pageLimit = await checkRateLimit(
              `page-req:${clientIp}`,
              PAGE_RATE_LIMIT,
              PAGE_RATE_WINDOW_MS
            );
            if (!pageLimit.allowed) {
              response = createChallengeRedirect(request);
              const duration = Math.round(performance.now() - start);
              const status = response.status || 302;
              logAccess(method, pathname, status, duration, clientIp);
              trackRequest({
                ip: clientIp, method, path: pathname, statusCode: status, duration,
                userEmail, userId, userAgent, cfCountry,
              }).catch(() => {});
              return response;
            }
          } catch {
            // Fail-open if rate limiter errors
          }
        }
      }

      // ── 3. SESSION & BLOCKLIST CHECK ──
      // Use NextAuth's auth() to securely decrypt the JWE token
      const session = await auth();
      userEmail = session?.user?.email ?? null;
      userId = session?.user?.id ?? null;

      let userBlocked = false;
      if (userId) {
        try {
          const [userIdBlocked, emailBlocked] = await Promise.all([
            isUserBlocked(userId),
            userEmail ? isEmailBlocked(userEmail) : Promise.resolve(false),
          ]);
          userBlocked = userIdBlocked || emailBlocked;
        } catch {
          userBlocked = false;
        }
      }

      if (userBlocked) {
        response = createLoginRedirect(request, 'blocked');
      } else if (!isProtectedPath(pathname)) {
        response = NextResponse.next({ request: { headers: requestHeaders } });
      } else if (session) {
        response = NextResponse.next({ request: { headers: requestHeaders } });
      } else {
        response = createLoginRedirect(request);
      }
    }
  } catch {
      ipBlocked = false;
    }

        // ── 1b. BOT SCANNER CHECK (Instant 404) ──
    // Catches bots looking for PHP/WordPress/Env files and rejects them 
    // immediately so they log as 404 instead of middleware 200 pass-throughs.
    if (!ipBlocked && isBotScannerPath(pathname)) {
      response = new NextResponse('Not Found', { 
        status: 404,
        headers: { 'Content-Type': 'text/plain' }
      });
    } else if (ipBlocked) {

      response = createIpBlockedResponse();
    } else {
      // ── 2. RATE LIMIT CHECKS (applied only to GET requests) ──
      const hasClearedCookie =
        request.cookies.get('cf_cleared')?.value === 'verified';

      if (method === 'GET' && !hasClearedCookie && !isBot) {
        // 2a. Resume view rate limit (anti-scraping) — stricter, per hour
        if (isResumeViewPath(pathname)) {
          try {
            const resumeLimit = await checkRateLimit(
              `resume-view:${clientIp}`,
              RESUME_VIEW_RATE_LIMIT,
              RESUME_VIEW_RATE_WINDOW_MS
            );
            if (!resumeLimit.allowed) {
              response = createChallengeRedirect(request);
              const duration = Math.round(performance.now() - start);
              const status = response.status || 302;
              logAccess(method, pathname, status, duration, clientIp);
              trackRequest({
                ip: clientIp,
                method,
                path: pathname,
                statusCode: status,
                duration,
                userEmail,
                userId,
                userAgent,
                cfCountry,
              }).catch(() => {});
              return response;
            }
          } catch {
            // Fail-open if rate limiter errors
          }
        }
        // 2b. General page rate limit — looser, per minute, exempts auth/challenge pages
        else if (!isPageRateLimitExempt(pathname)) {
          try {
            const pageLimit = await checkRateLimit(
              `page-req:${clientIp}`,
              PAGE_RATE_LIMIT,
              PAGE_RATE_WINDOW_MS
            );
            if (!pageLimit.allowed) {
              response = createChallengeRedirect(request);
              const duration = Math.round(performance.now() - start);
              const status = response.status || 302;
              logAccess(method, pathname, status, duration, clientIp);
              trackRequest({
                ip: clientIp,
                method,
                path: pathname,
                statusCode: status,
                duration,
                userEmail,
                userId,
                userAgent,
                cfCountry,
              }).catch(() => {});
              return response;
            }
          } catch {
            // Fail-open if rate limiter errors
          }
        }
      }

      // ── 3. SESSION & BLOCKLIST CHECK ──
      // Use NextAuth's auth() to securely decrypt the JWE token
      const session = await auth();
      userEmail = session?.user?.email ?? null;
      userId = session?.user?.id ?? null;

      let userBlocked = false;
      if (userId) {
        try {
          const [userIdBlocked, emailBlocked] = await Promise.all([
            isUserBlocked(userId),
            userEmail ? isEmailBlocked(userEmail) : Promise.resolve(false),
          ]);
          userBlocked = userIdBlocked || emailBlocked;
        } catch {
          userBlocked = false;
        }
      }

      if (userBlocked) {
        response = createLoginRedirect(request, 'blocked');
      } else if (!isProtectedPath(pathname)) {
        response = NextResponse.next({ request: { headers: requestHeaders } });
      } else if (session) {
        response = NextResponse.next({ request: { headers: requestHeaders } });
      } else {
        response = createLoginRedirect(request);
      }
    }
  } catch {
    // Fail-closed: If DB/Auth fails, block access and return 500.
    // This prevents unauthenticated access during database outages.
    response = new NextResponse('Service Unavailable', { 
      status: 503,
      headers: { 'Content-Type': 'text/plain' } 
    });
  }

  const duration = Math.round(performance.now() - start);
  const status = response.status || 200;
  logAccess(method, pathname, status, duration, clientIp);

  // Track request asynchronously (fire-and-forget)
  trackRequest({
    ip: clientIp,
    method,
    path: pathname,
    statusCode: status,
    duration,
    userEmail,
    userId,
    userAgent,
    cfCountry,
  }).catch(() => {});

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};