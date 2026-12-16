// src/app/admin/layout.tsx
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { isAdmin, isAdminTotpEnrolled, isAdminTotpVerified } from '@/lib/adminAuth';
import AdminShell from '@/components/Admin/AdminShell';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const isAdm = await isAdmin();
  if (!isAdm) {
    redirect('/');
  }

  const headersList = await headers();
  const pathname = headersList.get('x-pathname') || '';

  const isTwoFactorRoute = pathname === '/admin/two-factor';
  const isApiRoute = pathname.startsWith('/api/admin/verify-totp') || pathname.startsWith('/api/admin/totp-enroll');

  const enrolled = await isAdminTotpEnrolled();
  const verified = await isAdminTotpVerified();

  // If fully authenticated, prevent accessing the 2FA setup page
  if (isTwoFactorRoute && enrolled && verified) {
    redirect('/admin');
  }

  // If not fully authenticated, block access to anything except the 2FA page and its APIs
  if ((!enrolled || !verified) && !isTwoFactorRoute && !isApiRoute) {
    redirect('/admin/two-factor');
  }

  return <AdminShell>{children}</AdminShell>;
}