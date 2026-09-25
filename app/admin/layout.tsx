import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';
import { AdminLayoutClient } from '@/components/admin/AdminLayoutClient';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';
import { hasVerifiedClerkSecondFactor } from '@/lib/admin/clerkMfa';

export const metadata: Metadata = {
  title: 'Admin Control Center — TaiyariBook',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // 1. ⚠️ DEV ONLY: Skip server-side admin check when bypass is enabled
  if (process.env.ADMIN_DEV_BYPASS === 'true' || process.env.NEXT_PUBLIC_ADMIN_DEV_BYPASS === 'true') {
    return <AdminLayoutClient>{children}</AdminLayoutClient>;
  }

  const serverSupabase = await createClient();
  const dbClient = isServiceRoleConfigured() ? getPyqServerSupabase() : serverSupabase;

  // 2. Clerk session check
  let clerkUserId: string | null = null;
  let factorVerificationAge: [number, number] | null | undefined = undefined;
  try {
    const clerkAuth = await auth();
    clerkUserId = clerkAuth?.userId ?? null;
    factorVerificationAge = clerkAuth?.factorVerificationAge;
  } catch {
    // Outside Clerk request context or error, fall through to Supabase
  }

  if (clerkUserId) {
    // Resolve profile using clerk_user_id
    const { data: profile } = await dbClient
      .from('profiles')
      .select('id, email')
      .eq('clerk_user_id', clerkUserId)
      .maybeSingle();

    if (!profile) {
      redirect('/dashboard?error=unauthorized');
    }

    const isSuperAdminEmail = profile.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();

    const { data: adminRecord } = await dbClient
      .from('admin_users')
      .select('role_id, status')
      .eq('user_id', profile.id)
      .maybeSingle();

    const isAuthorizedAdmin =
      isSuperAdminEmail ||
      (adminRecord &&
        adminRecord.status === 'active' &&
        ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

    if (!isAuthorizedAdmin) {
      redirect('/dashboard?error=unauthorized');
    }

    // Defense-in-depth check for Clerk MFA verification:
    // If not on mfa-setup/mfa-verify, require verified second factor
    const headerList = await headers();
    const currentPath = headerList.get('x-current-path') || '';
    const isMfaPage = currentPath.startsWith('/admin/mfa-setup') || currentPath.startsWith('/admin/mfa-verify');

    if (!isMfaPage && currentPath.startsWith('/admin') && !hasVerifiedClerkSecondFactor(factorVerificationAge)) {
      redirect('/admin/mfa-setup?redirect=/admin');
    }

    return <AdminLayoutClient>{children}</AdminLayoutClient>;
  }

  // 3. Legacy Supabase Auth fallback
  const { data: { user } } = await serverSupabase.auth.getUser();

  if (!user) {
    redirect('/auth/login?redirect=/admin');
  }

  const isSuperAdminEmail = user.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();

  const { data: adminRecord } = await dbClient
    .from('admin_users')
    .select('role_id, status')
    .eq('user_id', user.id)
    .maybeSingle();

  const isAuthorizedAdmin =
    isSuperAdminEmail ||
    (adminRecord &&
      adminRecord.status === 'active' &&
      ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

  if (!isAuthorizedAdmin) {
    redirect('/dashboard?error=unauthorized');
  }

  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
