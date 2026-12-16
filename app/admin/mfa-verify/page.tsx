import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AdminMfaVerifyClient } from '@/components/admin/AdminMfaVerifyClient';
import { AdminClerkMfaVerifyClient } from '@/components/admin/AdminClerkMfaVerifyClient';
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

  // 1. Clerk authentication branch: app-level TOTP challenge
  if (authResult.authSource === 'clerk') {
    if (authResult.isMfaVerified) {
      redirect('/admin');
    }
    if (!authResult.isMfaEnrolled) {
      redirect('/admin/mfa-setup');
    }
    return (
      <Suspense fallback={null}>
        <AdminClerkMfaVerifyClient />
      </Suspense>
    );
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
