'use client';

import React, { useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, AlertTriangle, RefreshCw } from 'lucide-react';
import { getSafeAdminRedirect } from '@/lib/admin/mfa';
import { AdminMfaShell, CodeInput } from '@/components/admin/mfa/AdminMfaShell';

/** App-level TOTP challenge for Clerk-authenticated administrators. */
export function AdminClerkMfaVerifyClient() {
  const searchParams = useSearchParams();
  const redirectTo = getSafeAdminRedirect(searchParams.get('redirect'));

  const [useRecovery, setUseRecovery] = useState(false);
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const ready = useRecovery ? code.replace(/-/g, '').length === 10 : code.length === 6;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/mfa/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || 'Incorrect code.');
      if (typeof json.remainingRecoveryCodes === 'number') {
        setNotice(`Recovery code accepted. ${json.remainingRecoveryCodes} left. Ask a super admin to reset your 2FA if you've lost your phone.`);
        setTimeout(() => window.location.assign(redirectTo), 2500);
        return;
      }
      window.location.assign(redirectTo);
    } catch (err: any) {
      setError(err.message || 'Incorrect code.');
      setCode('');
      setSubmitting(false);
    }
  };

  return (
    <AdminMfaShell subtitle="Two-factor verification">
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex items-start space-x-3">
          <div className="w-11 h-11 rounded-xl bg-brand-500/10 border border-brand-500/30 flex-shrink-0 flex items-center justify-center text-brand-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Enter your verification code</h2>
            <p className="text-sm text-slate-300">
              {useRecovery
                ? 'Enter one of the recovery codes you saved when you set up 2FA.'
                : 'Open your authenticator app and enter the 6-digit code for TaiyariBook.'}
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-3">
          <CodeInput key={useRecovery ? 'r' : 't'} value={code} onChange={setCode} recovery={useRecovery} />
          <button
            type="submit"
            disabled={submitting || !ready}
            className="w-full px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
            Verify
          </button>
        </form>

        <button
          type="button"
          onClick={() => {
            setUseRecovery((v) => !v);
            setCode('');
            setError(null);
          }}
          className="w-full text-xs text-slate-400 hover:text-white underline"
        >
          {useRecovery ? 'Use authenticator app instead' : 'Lost your phone? Use a recovery code'}
        </button>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}
        {notice && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">{notice}</div>
        )}
      </div>
    </AdminMfaShell>
  );
}
