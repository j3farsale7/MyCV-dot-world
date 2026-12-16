import fs from 'fs';
import path from 'path';

const EXPORT_DIR = path.join(process.cwd(), 'tmp', 'exports');

export function getExportFilePath(filename: string) {
  if (!fs.existsSync(EXPORT_DIR)) fs.mkdirSync(EXPORT_DIR, { recursive: true });
  return path.join(EXPORT_DIR, filename);
}

export function cleanupOldExports(maxAgeMinutes: number = 10) {
  if (!fs.existsSync(EXPORT_DIR)) return;
  const now = Date.now();
  const files = fs.readdirSync(EXPORT_DIR);
  for (const file of files) {
    const filePath = path.join(EXPORT_DIR, file);
    const stats = fs.statSync(filePath);
    const ageMinutes = (now - stats.mtimeMs) / 1000 / 60;
    if (ageMinutes > maxAgeMinutes) {
      fs.unlinkSync(filePath);
    }
  }
}