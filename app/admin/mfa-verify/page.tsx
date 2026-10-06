import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminMfaVerifyClient } from '@/components/admin/AdminMfaVerifyClient';
import { resolveServerAdminAuth } from '@/lib/admin/serverAuth';

export const metadata: Metadata = {
  title: 'Two-Factor Authentication Verification — TaiyariBook Admin',
  description: 'Enter your 6-digit Google Authenticator code to access TaiyariBook Administrator Control Center.',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminMfaVerifyPage() {
  const authResult = await resolveServerAdminAuth();

  if (!authResult.authenticated) {
    redirect('/auth/login?redirect=/admin');
  }

  // Normal users MUST NEVER reach or see MFA verify
  if (!authResult.authorized) {
    redirect('/dashboard?error=unauthorized');
  }

  // 1. Clerk authentication branch
  if (authResult.authSource === 'clerk') {
    // If Clerk second factor is already verified, forward to /admin
    if (authResult.isMfaVerified) {
      redirect('/admin');
    }

    // Clerk admin with unverified MFA does not use Supabase verification; direct to setup
    redirect('/admin/mfa-setup');
  }

  // 2. Legacy Supabase Auth fallback
  if (authResult.aalLevel === 'aal2') {
    redirect('/admin');
  }

  return (
    <Suspense fallback={null}>
      <AdminMfaVerifyClient />
    </Suspense>
  );
}
