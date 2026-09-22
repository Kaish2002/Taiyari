import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PRIMARY_SUPER_ADMIN_EMAIL } from '@/lib/admin/rbac';
import { AdminMfaSetupClient } from '@/components/admin/AdminMfaSetupClient';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication Setup — TaiyariBook Admin',
  description: 'Set up mandatory Google Authenticator TOTP multi-factor authentication for TaiyariBook administrators.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminMfaSetupPage() {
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

  // Normal users MUST NEVER reach or see MFA setup
  if (!isAuthorizedAdmin) {
    redirect('/dashboard?error=unauthorized');
  }

  // If already at AAL2 or already has enrolled factor (nextLevel === 'aal2'), bounce back to /admin
  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.currentLevel === 'aal2' || aalData?.nextLevel === 'aal2') {
    redirect('/admin');
  }

  return (
    <Suspense fallback={null}>
      <AdminMfaSetupClient />
    </Suspense>
  );
}
