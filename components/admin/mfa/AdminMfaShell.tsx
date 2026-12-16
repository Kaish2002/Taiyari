'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { useClerk } from '@clerk/nextjs';
import { ShieldCheck, LogOut, Sparkles } from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';

/** Full-screen chrome shared by the admin 2FA setup and verification screens. */
export function AdminMfaShell({ subtitle, children }: { subtitle: string; children: React.ReactNode }) {
  const router = useRouter();
  const { logout } = useAuth();
  const { signOut } = useClerk();

  const handleSignOut = async () => {
    await fetch('/api/admin/mfa/verify', { method: 'DELETE' }).catch(() => null);
    try {
      await logout();
    } catch {
      await signOut();
    }
    router.replace('/auth/login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      <header className="max-w-xl w-full mx-auto flex items-center justify-between py-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600/20 border border-brand-500/40 flex items-center justify-center text-brand-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white tracking-tight">TaiyariBook Admin</h1>
            <p className="text-xs text-slate-400">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="text-xs text-slate-400 hover:text-rose-400 flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-800 hover:border-rose-900/50 hover:bg-rose-950/20 transition-all font-medium"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </header>

      <main className="max-w-xl w-full mx-auto my-8">{children}</main>

      <footer className="max-w-xl w-full mx-auto py-4 text-center border-t border-slate-800 text-slate-500 text-xs flex items-center justify-center space-x-2">
        <Sparkles className="w-3.5 h-3.5 text-brand-400" />
        <span>TaiyariBook admin security &copy; {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}

export function CodeInput({
  value,
  onChange,
  recovery = false,
  autoFocus = true,
}: {
  value: string;
  onChange: (v: string) => void;
  recovery?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <input
      type="text"
      inputMode={recovery ? 'text' : 'numeric'}
      autoComplete="one-time-code"
      autoFocus={autoFocus}
      maxLength={recovery ? 11 : 6}
      value={value}
      onChange={(e) =>
        onChange(recovery ? e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '') : e.target.value.replace(/\D/g, ''))
      }
      placeholder={recovery ? 'XXXXX-XXXXX' : '000000'}
      aria-label={recovery ? 'Recovery code' : '6-digit authenticator code'}
      className="w-full text-center tracking-[0.4em] font-mono text-2xl font-bold bg-slate-950 border border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 outline-none rounded-xl py-3 text-white placeholder:text-slate-700"
    />
  );
}
