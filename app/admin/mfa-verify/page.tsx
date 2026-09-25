import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { auth } from '@clerk/nextjs/server';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';
import { AdminMfaVerifyClient } from '@/components/admin/AdminMfaVerifyClient';
import { getPyqServerSupabase, isServiceRoleConfigured } from '@/lib/supabase/pyqServerClient';
import { hasVerifiedClerkSecondFactor } from '@/lib/admin/clerkMfa';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication Verification — TaiyariBook Admin',
  description: 'Enter your 6-digit Google Authenticator code to access TaiyariBook Administrator Control Center.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminMfaVerifyPage() {
  const serverSupabase = await createClient();
  const dbClient = isServiceRoleConfigured() ? getPyqServerSupabase() : serverSupabase;

  // 1. Clerk session check
  let clerkUserId: string | null = null;
  let factorVerificationAge: [number, number] | null | undefined = undefined;
  try {
    const clerkAuth = await auth();
    clerkUserId = clerkAuth?.userId ?? null;
    factorVerificationAge = clerkAuth?.factorVerificationAge;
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

    // If Clerk second factor is already verified, forward to /admin
    if (hasVerifiedClerkSecondFactor(factorVerificationAge)) {
      redirect('/admin');
    }

    // Clerk admin with unverified MFA does not use Supabase verification; direct to setup
    redirect('/admin/mfa-setup');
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

  // Normal users MUST NEVER reach or see MFA verify
  if (!isAuthorizedAdmin) {
    redirect('/dashboard?error=unauthorized');
  }

  const { data: aalData } = await serverSupabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.currentLevel === 'aal2') {
    redirect('/admin');
  }

  if (aalData?.nextLevel !== 'aal2') {
    redirect('/admin/mfa-setup');
  }

  return (
    <Suspense fallback={null}>
      <AdminMfaVerifyClient />
    </Suspense>
  );
}
