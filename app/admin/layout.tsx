import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { AdminLayoutClient } from '@/components/admin/AdminLayoutClient';
import { resolveServerAdminAuth } from '@/lib/admin/serverAuth';

export const metadata: Metadata = {
  title: 'Admin Control Center — TaiyariBook',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // 1. ⚠️ DEV ONLY: Skip server-side admin check when bypass is enabled in non-production environments
  if (
    process.env.NODE_ENV !== 'production' &&
    (process.env.ADMIN_DEV_BYPASS === 'true' || process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true')
  ) {
    return <AdminLayoutClient>{children}</AdminLayoutClient>;
  }

  const authResult = await resolveServerAdminAuth();

  if (!authResult.authenticated) {
    redirect('/auth/login?redirect=/admin');
  }

  if (!authResult.authorized) {
    redirect('/dashboard?error=unauthorized');
  }

  // Defense-in-depth check for MFA verification:
  // If not on mfa-setup/mfa-verify, require verified second factor
  const headerList = await headers();
  const currentPath = headerList.get('x-current-path') || '';
  const isMfaPage = currentPath.startsWith('/admin/mfa-setup') || currentPath.startsWith('/admin/mfa-verify');

  if (!isMfaPage) {
    if (authResult.authSource === 'supabase' && authResult.aalLevel !== 'aal2') {
      redirect('/admin/mfa-setup?redirect=/admin');
    }
    if (authResult.authSource === 'clerk' && !authResult.isMfaVerified) {
      redirect(authResult.isMfaEnrolled ? '/admin/mfa-verify?redirect=/admin' : '/admin/mfa-setup?redirect=/admin');
    }
  }

  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
