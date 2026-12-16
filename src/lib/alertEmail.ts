// src/lib/alertEmail.ts
import nodemailer from 'nodemailer';
import { getMongoDb } from './mongodb';

export type AlertType = 'rate-limit' | 'auth-burst' | 'export-spam';

export async function logAndNotifyAlert(
  type: AlertType,
  identifier: string,
  message: string
): Promise<void> {
  const db = await getMongoDb();
  await db.collection('alerts').insertOne({
    type,
    identifier,
    message,
    timestamp: new Date(),
    resolved: false,
  });

  const adminEmail = process.env.ADMIN_EMAIL;
  if (!adminEmail || !process.env.SMTP_USER || !process.env.SMTP_PASS) return;

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: adminEmail,
      subject: `⚠️ [CVDS Alert] ${type.toUpperCase()} - ${identifier}`,
      html: `
        <div style="font-family: sans-serif; padding: 20px; border: 1px solid #eee; border-radius: 8px;">
          <h2 style="color: #ff3b30;">Security Alert Triggered</h2>
          <p><strong>Type:</strong> ${type}</p>
          <p><strong>Identifier:</strong> <code>${identifier}</code></p>
          <p><strong>Message:</strong> ${message}</p>
          <p><strong>Timestamp:</strong> ${new Date().toISOString()}</p>
          <hr />
          <p style="font-size: 12px; color: #666;">Review details in the Admin Dashboard → Security tab.</p>
        </div>
      `,
    });
  } catch (error) {
    console.error('Failed to send admin alert email:', error);
  }
}