import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminMfaSetupClient } from '@/components/admin/AdminMfaSetupClient';
import { AdminClerkMfaSetupClient } from '@/components/admin/AdminClerkMfaSetupClient';
import { resolveServerAdminAuth } from '@/lib/admin/serverAuth';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication Setup — TaiyariBook Admin',
  description: 'Set up mandatory Google Authenticator TOTP multi-factor authentication for TaiyariBook administrators.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminMfaSetupPage() {
  const authResult = await resolveServerAdminAuth();

  if (!authResult.authenticated) {
    redirect('/auth/login?redirect=/admin');
  }

  // Normal users MUST NEVER reach or see MFA setup
  if (!authResult.authorized) {
    redirect('/dashboard?error=unauthorized');
  }

  // 1. Clerk authentication branch: app-level TOTP enrolment
  if (authResult.authSource === 'clerk') {
    if (authResult.isMfaVerified) {
      redirect('/admin');
    }
    if (authResult.isMfaEnrolled) {
      redirect('/admin/mfa-verify');
    }
    return (
      <Suspense fallback={null}>
        <AdminClerkMfaSetupClient />
      </Suspense>
    );
  }

  // 2. Legacy Supabase Auth fallback
  if (authResult.aalLevel === 'aal2') {
    redirect('/admin');
  }

  return (
    <Suspense fallback={null}>
      <AdminMfaSetupClient />
    </Suspense>
  );
}
