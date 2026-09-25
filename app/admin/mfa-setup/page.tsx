import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';
import { AdminMfaSetupClient } from '@/components/admin/AdminMfaSetupClient';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication Setup — TaiyariBook Admin',
  description: 'Set up mandatory Google Authenticator TOTP multi-factor authentication for TaiyariBook administrators.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminMfaSetupPage() {
  const serverSupabase = await createClient();
  const dbClient = isServiceRoleConfigured() ? getPyqServerSupabase() : serverSupabase;

  // 1. Clerk session check
  let clerkUserId: string | null = null;
  try {
    const clerkAuth = await auth();
    clerkUserId = clerkAuth?.userId ?? null;
  } catch {
    // Outside Clerk context, fall through to Supabase
  }

  if (clerkUserId) {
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

    // Clerk-authenticated admin does not use Supabase MFA setup.
    // Redirect to /admin so they do not enter a dead-end Supabase MFA flow.
    redirect('/admin');
  }

  // 2. Legacy Supabase Auth fallback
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

  // Normal users MUST NEVER reach or see MFA setup
  if (!isAuthorizedAdmin) {
    redirect('/dashboard?error=unauthorized');
  }

  // If already at AAL2 or already has enrolled factor (nextLevel === 'aal2'), bounce back to /admin
  const { data: aalData } = await serverSupabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.currentLevel === 'aal2' || aalData?.nextLevel === 'aal2') {
    redirect('/admin');
  }

  return (
    <Suspense fallback={null}>
      <AdminMfaSetupClient />
    </Suspense>
  );
}
