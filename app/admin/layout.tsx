import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';
import { AdminLayoutClient } from '@/components/admin/AdminLayoutClient';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';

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
  try {
    const clerkAuth = await auth();
    clerkUserId = clerkAuth?.userId ?? null;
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
