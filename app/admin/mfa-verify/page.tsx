import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';
import { AdminMfaVerifyClient } from '@/components/admin/AdminMfaVerifyClient';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication Verification — TaiyariBook Admin',
  description: 'Enter your 6-digit Google Authenticator code to access TaiyariBook Administrator Control Center.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminMfaVerifyPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/login?redirect=/admin');
  }

  const isSuperAdminEmail = user.email?.toLowerCase() === PRIMARY_SUPER_ADMIN_EMAIL.toLowerCase();

  const { data: adminRecord } = await supabase
    .from('admin_users')
    .select('role_id, status')
    .eq('user_id', user.id)
    .maybeSingle();

  const isAuthorizedAdmin = isSuperAdminEmail || (adminRecord && adminRecord.status === 'active' && ['admin', 'super_admin', 'moderator'].includes(adminRecord.role_id));

  // Normal users MUST NEVER reach or see MFA verify
  if (!isAuthorizedAdmin) {
    redirect('/dashboard?error=unauthorized');
  }

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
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
