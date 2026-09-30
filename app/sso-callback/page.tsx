'use client';

import React from 'react';
import { AuthenticateWithRedirectCallback } from '@clerk/nextjs';
import { Loader2 } from 'lucide-react';

export default function SSOCallbackPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-b from-slate-50 to-slate-100/50 p-4">
      <div className="flex flex-col items-center space-y-4 bg-white p-8 rounded-3xl shadow-xl border border-slate-200/80 max-w-sm w-full text-center">
        <Loader2 className="w-8 h-8 animate-spin text-brand-600" />
        <h2 className="text-lg font-bold text-slate-800">Signing you in...</h2>
        <p className="text-xs text-slate-500">Completing authentication and redirecting to TaiyariBook.</p>
        <AuthenticateWithRedirectCallback signInFallbackRedirectUrl="/dashboard" signUpFallbackRedirectUrl="/onboarding" />
      </div>
    </div>
  );
}
