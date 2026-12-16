// src/lib/whatsappService.ts
import {
  makeWASocket,
  // Renamed to avoid react-hooks/rules-of-hooks false positive
  useMultiFileAuthState as baileysMultiFileAuthState,
  DisconnectReason,
  fetchLatestBaileysVersion,
  type WASocket,
  type ConnectionState as BaileysConnectionState,
} from '@whiskeysockets/baileys';
import pino from 'pino';
import path from 'path';
import fs from 'fs';
import { toDataURL } from 'qrcode';

const AUTH_DIR = path.join(process.cwd(), 'data', 'whatsapp-auth');

// Keep logs quiet in prod; show warnings in dev
const logger = pino({
  level: process.env.NODE_ENV === 'production' ? 'silent' : 'warn',
});

export type WhatsAppConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected';

export type WhatsAppStatus = {
  state: WhatsAppConnectionState;
  phoneNumber: string | null;
  hasQr: boolean;
};

class WhatsAppService {
  private socket: WASocket | null = null;
  private state: WhatsAppConnectionState = 'disconnected';
  private latestQrDataUrl: string | null = null;
  private latestQrUpdatedAt: number = 0;
  private connectedPhoneNumber: string | null = null;
  private initPromise: Promise<void> | null = null;
  private reconnectTimer: NodeJS.Timeout | null = null;

  // True once makeWASocket() has been called and the socket is alive
  // (whether it's waiting for a QR scan, connected, or mid-reconnect).
  // This prevents duplicate sockets if ensureInitialized() is called
  // multiple times in quick succession (e.g. instrumentation + API hit).
  private socketBooted = false;

  getStatus(): WhatsAppStatus {
    return {
      state: this.state,
      phoneNumber: this.connectedPhoneNumber,
      hasQr: this.state !== 'connected' && this.latestQrDataUrl !== null,
    };
  }

  getQrDataUrl(): string | null {
    return this.latestQrDataUrl;
  }

  getQrUpdatedAt(): number {
    return this.latestQrUpdatedAt;
  }

  /**
   * Boots the Baileys socket if it isn't already running.
   * Safe to call many times — subsequent calls are no-ops while the
   * socket is alive.
   */
  async ensureInitialized(): Promise<void> {
    if (process.env.WHATSAPP_ENABLED === 'false') {
      this.state = 'disconnected';
      return;
    }
    if (this.socketBooted) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.boot()
      .then(() => {
        this.socketBooted = true;
      })
      .catch((err) => {
        // Allow a future call to retry
        this.initPromise = null;
        throw err;
      });

    return this.initPromise;
  }

  private async boot(): Promise<void> {
    if (!fs.existsSync(AUTH_DIR)) {
      fs.mkdirSync(AUTH_DIR, { recursive: true });
    }

    // Loads saved credentials from disk (if any). Baileys will use these
    // to silently reconnect without a QR scan when they're still valid.
    const { state, saveCreds } = await baileysMultiFileAuthState(AUTH_DIR);

    // fetchLatestBaileysVersion() hits the network; fall back if offline.
    let version: [number, number, number] = [2, 3000, 1015901307];
    try {
      const latest = await fetchLatestBaileysVersion();
      version = latest.version;
    } catch {
      // offline / blocked — use fallback
    }

    const sock = makeWASocket({
      version,
      auth: state,
      logger,
      printQRInTerminal: false,
      browser: ['Resume Builder', 'Chrome', '1.0.0'],
      generateHighQualityLinkPreview: false,
      // Keep the connection alive through transient network blips
      shouldSyncHistoryMessage: () => false,
    });

    this.socket = sock;

    sock.ev.on(
      'connection.update',
      (update: Partial<BaileysConnectionState>) => {
        this.handleConnectionUpdate(update);
      },
    );

    sock.ev.on('creds.update', saveCreds);
  }

  private async handleConnectionUpdate(
    update: Partial<BaileysConnectionState>,
  ): Promise<void> {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      this.latestQrDataUrl = await toDataURL(qr, { width: 280, margin: 1 });
      this.latestQrUpdatedAt = Date.now();
      this.state = 'connecting';
      console.log('[WhatsApp] QR code generated — waiting for scan.');
    }

    if (connection === 'open') {
      this.state = 'connected';
      this.latestQrDataUrl = null;
      const rawId = (this.socket as WASocket | null)?.user?.id ?? null;
      this.connectedPhoneNumber = rawId ? rawId.split(':')[0] : null;
      console.log(
        `[WhatsApp] Connected as ${this.connectedPhoneNumber ?? 'unknown'}.`,
      );
      return;
    }

    if (connection === 'close') {
      const err = lastDisconnect?.error as
        | { output?: { statusCode?: number } }
        | undefined;
      const statusCode = err?.output?.statusCode;
      const loggedOut = statusCode === DisconnectReason.loggedOut;

      this.state = 'disconnected';
      this.socket = null;
      this.socketBooted = false;
      this.initPromise = null;

      if (loggedOut) {
        // Session invalidated from the phone — admin must re-scan QR.
        this.latestQrDataUrl = null;
        console.warn(
          '[WhatsApp] Logged out from phone. Visit /admin/whatsapp to re-pair.',
        );
        return;
      }

      console.log(
        `[WhatsApp] Disconnected (code ${statusCode ?? 'unknown'}). Reconnecting in 3s...`,
      );

      // Auto-reconnect with backoff for any other disconnect reason
      if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
      this.reconnectTimer = setTimeout(() => {
        this.ensureInitialized().catch((e) =>
          console.error('[WhatsApp] reconnect failed:', e),
        );
      }, 3000);
    }
  }

  /**
   * Sends a plain text message to a phone number in E.164 format (e.g. "+963...").
   */
  async sendMessage(phoneE164: string, text: string): Promise<boolean> {
    if (process.env.WHATSAPP_ENABLED === 'false') {
      throw new Error('WhatsApp service is currently disabled.');
    }
    await this.ensureInitialized();

    if (this.state !== 'connected' || !this.socket) {
      throw new Error(
        'WhatsApp service is not connected. Ask the admin to pair a device.',
      );
    }

    const digits = phoneE164.replace(/[^\d]/g, '');
    if (digits.length < 8 || digits.length > 15) {
      throw new Error('Invalid phone number.');
    }

    const jid = `${digits}@s.whatsapp.net`;

    try {
      await this.socket.sendMessage(jid, { text });
      return true;
    } catch (err) {
      console.error('[WhatsApp] sendMessage failed:', err);
      return false;
    }
  }
}

// Singleton that survives Next.js hot-reload in development.
// `globalThis` persists across HMR updates, so the same socket stays alive
// even when this module is re-evaluated.
type GlobalWithWhatsApp = typeof globalThis & {
  __mycvWhatsAppService?: WhatsAppService;
};
const globalRef = globalThis as GlobalWithWhatsApp;

export const whatsappService =
  globalRef.__mycvWhatsAppService ?? new WhatsAppService();

if (process.env.NODE_ENV !== 'production') {
  globalRef.__mycvWhatsAppService = whatsappService;
}