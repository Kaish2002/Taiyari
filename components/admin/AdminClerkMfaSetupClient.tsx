'use client';

import React, { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { UserProfile, useClerk } from '@clerk/nextjs';
import {
  ShieldCheck,
  KeyRound,
  LogOut,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { getSafeAdminRedirect } from '@/lib/admin/mfa';

export function AdminClerkMfaSetupClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = getSafeAdminRedirect(searchParams.get('redirect'));
  const { logout, user } = useAuth();
  const { signOut } = useClerk();

  const [checking, setChecking] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleContinue = async () => {
    setChecking(true);
    setNotice(null);
    try {
      // Reload router cache and attempt navigation to target admin page
      router.refresh();
      router.replace(redirectParam);
    } catch {
      setNotice('Unable to verify second factor. Please ensure Two-step verification is enabled below.');
    } finally {
      setTimeout(() => setChecking(false), 1000);
    }
  };

  const handleSignOut = async () => {
    try {
      await logout();
    } catch {
      await signOut();
    }
    router.replace('/auth/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Brand Bar */}
      <header className="max-w-4xl w-full mx-auto flex items-center justify-between py-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600/20 border border-brand-500/40 flex items-center justify-center text-brand-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              TaiyariBook Admin
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300 border border-brand-500/30">
                Security Enforced
              </span>
            </h1>
            <p className="text-xs text-slate-400">Mandatory Multi-Factor Authentication</p>
          </div>
        </div>

        <button
          onClick={handleSignOut}
          className="text-xs text-slate-400 hover:text-rose-400 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-800 hover:border-rose-900/50 hover:bg-rose-950/20 transition-all font-medium"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </header>

      {/* Main Content Area */}
      <main className="max-w-4xl w-full mx-auto my-8 space-y-6">
        {/* Instruction Banner */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl backdrop-blur-md">
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex-shrink-0 flex items-center justify-center text-amber-400">
              <KeyRound className="w-6 h-6" />
            </div>
            <div className="space-y-2 flex-1">
              <h2 className="text-lg font-bold text-white">
                Two-Factor Authentication (MFA) Required
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                To safeguard student records and administrative controls, all administrator accounts must have Two-step verification enabled.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                <div className="flex items-start space-x-2 text-xs text-slate-300 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                  <span className="font-bold text-brand-400">Step 1:</span>
                  <span>In the Security section below, click <strong>&quot;Two-step verification&quot;</strong> and add an Authenticator app (e.g. Google Authenticator) or SMS.</span>
                </div>
                <div className="flex items-start space-x-2 text-xs text-slate-300 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                  <span className="font-bold text-brand-400">Step 2:</span>
                  <span>Once enabled, click <strong>&quot;Continue to Admin Dashboard&quot;</strong> below. If prompted, re-verify your second factor.</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="mt-6 pt-5 border-t border-slate-700/60 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="text-xs text-slate-400">
              Signed in as <strong className="text-white">{user?.email || 'Administrator'}</strong>
            </div>

            <div className="flex items-center space-x-3 w-full sm:w-auto">
              <button
                onClick={handleContinue}
                disabled={checking}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-60 text-white font-bold text-xs shadow-lg shadow-brand-600/30 transition-all flex items-center justify-center space-x-2"
              >
                {checking ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Verifying MFA...</span>
                  </>
                ) : (
                  <>
                    <span>Continue to Admin Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>

          {notice && (
            <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{notice}</span>
            </div>
          )}
        </div>

        {/* Embedded Clerk User Profile (Hash routing with Security tab) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-2 sm:p-4">
          <UserProfile
            routing="hash"
            appearance={{
              elements: {
                rootBox: 'w-full',
                card: 'w-full shadow-none border-0 bg-transparent text-slate-100',
                navbar: 'border-r border-slate-800',
                navbarButton: 'text-slate-400 hover:text-white',
                headerTitle: 'text-white font-bold',
                headerSubtitle: 'text-slate-400',
                profileSectionTitleText: 'text-white font-semibold',
                profileSectionContent: 'text-slate-300',
                formButtonPrimary: 'bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs',
              },
            }}
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl w-full mx-auto py-4 text-center border-t border-slate-800 text-slate-500 text-xs flex items-center justify-center space-x-2">
        <Sparkles className="w-3.5 h-3.5 text-brand-400" />
        <span>TaiyariBook Administrative Security Protocol &copy; {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
