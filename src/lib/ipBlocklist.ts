// src/lib/ipBlocklist.ts
import {
  addToBlocklist,
  getBlocklistEntries,
  isIpBlocked as checkIpBlocked,
  removeFromBlocklist,
} from './blocklist';

export async function isIpBlocked(ip: string): Promise<boolean> {
  return checkIpBlocked(ip);
}

export async function blockIp(ip: string, reason?: string): Promise<void> {
  await addToBlocklist('ip', ip, reason);
}

export async function unblockIp(ip: string): Promise<void> {
  await removeFromBlocklist('ip', ip);
}

export async function getBlockedIps(): Promise<string[]> {
  const entries = await getBlocklistEntries();
  return entries
    .filter((e) => e.type === 'ip' && e.isActive)
    .map((e) => e.value);
}