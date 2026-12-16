'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { KeyRound, AlertTriangle, RefreshCw, Copy, Download, CheckCircle2, ArrowRight } from 'lucide-react';
import { getSafeAdminRedirect } from '@/lib/admin/mfa';
import { AdminMfaShell, CodeInput } from '@/components/admin/mfa/AdminMfaShell';

interface EnrollData {
  secret: string;
  uri: string;
  qrCode: string;
}

/**
 * App-level TOTP enrolment for Clerk-authenticated administrators.
 * 1. Scan QR in an authenticator app  2. Confirm a 6-digit code  3. Save recovery codes.
 */
export function AdminClerkMfaSetupClient() {
  const searchParams = useSearchParams();
  const redirectTo = getSafeAdminRedirect(searchParams.get('redirect'));

  const [enroll, setEnroll] = useState<EnrollData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [savedCodes, setSavedCodes] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const started = useRef(false);

  const startEnrolment = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/mfa/enroll', { method: 'POST' });
      const json = await res.json();
      if (res.status === 409) {
        window.location.assign(`/admin/mfa-verify?redirect=${encodeURIComponent(redirectTo)}`);
        return;
      }
      if (!res.ok || !json.success) throw new Error(json.error || 'Could not start 2FA setup.');
      setEnroll({ secret: json.secret, uri: json.uri, qrCode: json.qrCode });
    } catch (err: any) {
      setError(err.message || 'Could not start 2FA setup.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    startEnrolment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirmCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return;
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
      setRecoveryCodes(json.recoveryCodes || []);
    } catch (err: any) {
      setError(err.message || 'Incorrect code.');
      setCode('');
    } finally {
      setSubmitting(false);
    }
  };

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const downloadCodes = () => {
    if (!recoveryCodes) return;
    const blob = new Blob(
      [`TaiyariBook admin recovery codes\nEach code works once.\n\n${recoveryCodes.join('\n')}\n`],
      { type: 'text/plain' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'taiyaribook-admin-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  // Step 3: recovery codes
  if (recoveryCodes) {
    return (
      <AdminMfaShell subtitle="Two-factor authentication">
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-5">
          <div className="flex items-center space-x-3">
            <CheckCircle2 className="w-7 h-7 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">2FA is on. Save your recovery codes</h2>
          </div>
          <p className="text-sm text-slate-300">
            If you lose your phone, each of these codes lets you sign in once. They won&apos;t be shown again.
          </p>
          <div className="grid grid-cols-2 gap-2 bg-slate-950 border border-slate-800 rounded-xl p-4 font-mono text-sm text-white">
            {recoveryCodes.map((c) => (
              <span key={c} className="text-center py-1">{c}</span>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => copy(recoveryCodes.join('\n'), 'codes')}
              className="flex-1 px-4 py-2 rounded-xl border border-slate-700 text-slate-200 text-xs font-bold hover:bg-slate-700/50 flex items-center justify-center gap-2"
            >
              <Copy className="w-4 h-4" /> {copied === 'codes' ? 'Copied' : 'Copy'}
            </button>
            <button
              type="button"
              onClick={downloadCodes}
              className="flex-1 px-4 py-2 rounded-xl border border-slate-700 text-slate-200 text-xs font-bold hover:bg-slate-700/50 flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" /> Download
            </button>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" checked={savedCodes} onChange={(e) => setSavedCodes(e.target.checked)} />
            I&apos;ve saved these codes somewhere safe
          </label>
          <button
            type="button"
            disabled={!savedCodes}
            onClick={() => window.location.assign(redirectTo)}
            className="w-full px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2"
          >
            Continue to admin <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </AdminMfaShell>
    );
  }

  return (
    <AdminMfaShell subtitle="Set up two-factor authentication">
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex items-start space-x-3">
          <div className="w-11 h-11 rounded-xl bg-amber-500/10 border border-amber-500/30 flex-shrink-0 flex items-center justify-center text-amber-400">
            <KeyRound className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Two-factor authentication is required</h2>
            <p className="text-sm text-slate-300">
              Scan this QR code with Google Authenticator, Microsoft Authenticator or Authy, then enter the 6-digit code it shows.
            </p>
          </div>
        </div>

        {loading && (
          <div className="flex items-center justify-center py-10 text-slate-400 text-sm gap-2">
            <RefreshCw className="w-4 h-4 animate-spin" /> Preparing your authenticator…
          </div>
        )}

        {!loading && enroll && (
          <>
            <div className="flex flex-col items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={enroll.qrCode} alt="Authenticator QR code" width={200} height={200} className="rounded-xl bg-white p-2" />
              <div className="text-center">
                <p className="text-[11px] text-slate-400 mb-1">Can&apos;t scan? Enter this key manually:</p>
                <button
                  type="button"
                  onClick={() => copy(enroll.secret, 'secret')}
                  className="font-mono text-xs text-brand-300 break-all hover:text-brand-200"
                  title="Copy key"
                >
                  {enroll.secret.match(/.{1,4}/g)?.join(' ')} {copied === 'secret' ? '✓' : ''}
                </button>
              </div>
            </div>

            <form onSubmit={confirmCode} className="space-y-3">
              <CodeInput value={code} onChange={setCode} />
              <button
                type="submit"
                disabled={submitting || code.length !== 6}
                className="w-full px-5 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                {submitting ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
                Verify and turn on 2FA
              </button>
            </form>
          </>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
            </span>
            {!enroll && (
              <button type="button" onClick={startEnrolment} className="underline font-bold">
                Retry
              </button>
            )}
          </div>
        )}
      </div>
    </AdminMfaShell>
  );
}
