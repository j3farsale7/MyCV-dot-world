// src/lib/getClientIp.ts
import { headers } from 'next/headers';
import type { NextRequest } from 'next/server';

export async function getClientIp(req?: NextRequest | Request | null): Promise<string> {
  let cfIp: string | null = null;
  let realIp: string | null = null;
  let forwarded: string | null = null;

  if (req) {
    cfIp = req.headers.get('cf-connecting-ip');
    realIp = req.headers.get('x-real-ip');
    forwarded = req.headers.get('x-forwarded-for');
  } else {
    const h = await headers();
    cfIp = h.get('cf-connecting-ip');
    realIp = h.get('x-real-ip');
    forwarded = h.get('x-forwarded-for');
  }

  // 1. Strictly trust CF-Connecting-IP (Cloudflare's true client IP header)
  if (cfIp) {
    return cfIp.trim();
  }

  // 2. Fallback to X-Real-IP (For local dev or non-Cloudflare setups)
  if (realIp) {
    return realIp.trim();
  }

  // 3. Fallback to X-Forwarded-For
  if (forwarded) {
    const ips = forwarded.split(',').map(ip => ip.trim()).filter(Boolean);
    if (ips.length > 0) {
      return ips[ips.length - 1];
    }
  }

  return '127.0.0.1';
}