'use client';

import React, { Suspense } from 'react';
import { AuthSplitCard } from '@/components/auth/AuthSplitCard';

function AuthLoadingFallback() {
  return (
    <div className="w-full max-w-[1020px] min-h-[640px] bg-white rounded-3xl md:rounded-[2.25rem] shadow-xl border border-slate-200/80 animate-pulse flex items-center justify-center p-8">
      <div className="flex flex-col items-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-slate-200" />
        <div className="w-52 h-6 rounded-lg bg-slate-200" />
        <div className="w-40 h-4 rounded-lg bg-slate-100" />
        <div className="w-64 h-10 rounded-xl bg-slate-100 mt-4" />
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <div className="min-h-[calc(100vh-5rem)] flex items-center justify-center px-3 sm:px-4 py-8 lg:py-12 bg-gradient-to-b from-slate-50 to-slate-100/50">
      <Suspense fallback={<AuthLoadingFallback />}>
        <AuthSplitCard initialMode="signup" />
      </Suspense>
    </div>
  );
}
