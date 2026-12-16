// src/instrumentation.ts
// Next.js calls `register()` exactly once when a new server instance starts.
// We use it to auto-boot the WhatsApp socket so saved credentials are reused
// across `npm run dev` restarts — no QR re-scan required.

export async function register(): Promise<void> {
  if (process.env.WHATSAPP_ENABLED === 'false') return;
  // Only run in the Node.js runtime (not Edge, not during `next build`)
  if (
    process.env.NEXT_RUNTIME !== 'nodejs' ||
    process.env.NEXT_PHASE === 'phase-production-build'
  ) {
    return;
  }

  // Dynamic import keeps Baileys out of Edge bundles and avoids loading
  // the socket machinery unless we're actually starting a server.
  const { whatsappService } = await import('./lib/whatsappService');

  console.log('[WhatsApp] Auto-booting service from saved credentials...');

  // Fire-and-forget: don't block server startup. If it fails (e.g. no
  // internet yet), the service will retry when an API endpoint is hit.
  whatsappService.ensureInitialized().catch((err) => {
    console.error('[WhatsApp] Auto-boot failed (will retry on next request):', err);
  });
}