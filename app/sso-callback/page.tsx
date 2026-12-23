'use client';

import React from 'react';
import { AuthenticateWithRedirectCallback } from '@clerk/nextjs';
import { AdmitCard, CardScreenLogo } from '@/components/auth/AdmitCard';

/** Google sends the student here. It looks like the next screen, so the wait reads as one step. */
export default function SSOCallbackPage() {
  return (
    <div className="-mb-16 flex min-h-dvh flex-col bg-brand-950 text-white lg:mb-0">
      <div className="flex h-[60px] items-center px-5"><CardScreenLogo /></div>
      <div className="mx-auto w-full max-w-md px-5 pt-1.5">
        <AdmitCard stub={<span role="status">Signing you in…</span>} />
        <div aria-hidden className="mt-8 h-1 overflow-hidden rounded-full bg-white/15">
          <div className="h-full w-full animate-[sweep_1.1s_ease-in-out_infinite] rounded-full bg-saffron-400" />
        </div>
      </div>
      {/* Clerk draws its robot check here when it wants one */}
      <div id="clerk-captcha" className="mx-auto mt-6" />
      {/* A cancelled Google sign-in returns to our own pages, not the ones Clerk hosts */}
      <AuthenticateWithRedirectCallback
        signInUrl="/auth/login"
        signUpUrl="/auth/signup"
        signInFallbackRedirectUrl="/dashboard"
        signUpFallbackRedirectUrl="/onboarding"
      />
    </div>
  );
}
