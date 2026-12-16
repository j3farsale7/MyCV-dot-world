// next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  serverExternalPackages: [
    'mongodb',
    'nodemailer',
    'puppeteer-core',
    '@sparticuz/chromium',
    '@whiskeysockets/baileys',
    'qrcode',
    'pino',
  ],
  
  outputFileTracingIncludes: {
    '/api/export/pdf': ['./node_modules/@sparticuz/chromium/bin/**'],
    '/api/export/jpeg': ['./node_modules/@sparticuz/chromium/bin/**'],
    '/api/guest/export': ['./node_modules/@sparticuz/chromium/bin/**'],
  },

  // Body size limits for API routes
  experimental: {
    serverActions: {
      // Reverted back to 2mb! Images are now saved to disk, so the JSON payload is small again.
      bodySizeLimit: '2mb', 
    },
  },

  // FIX: Replaced deprecated `domains` with `remotePatterns`
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**', // Allows all HTTPS external images
      },
      {
        protocol: 'http',
        hostname: 'localhost', // For local dev
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1', // For local dev
      },
    ],
  },

  // Security headers
  async headers() {
    return [
      ...(process.env.VERCEL_ENV === 'preview' ? [{
        source: '/(.*)',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      }] : []),
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https: blob:",
              "font-src 'self' data:",
              "connect-src 'self' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
              "frame-src https://challenges.cloudflare.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default nextConfig;