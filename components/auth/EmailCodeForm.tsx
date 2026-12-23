'use client';

import React, { useState } from 'react';
import { AlertCircle, ArrowRight, RotateCcw } from 'lucide-react';
import { useClerk, useSignIn, useSignUp } from '@clerk/nextjs';

/** Used until Clerk's settings have loaded. Matches the minimum set in the Clerk dashboard. */
const DEFAULT_MIN_PASSWORD = 15;

/** The shortest password Clerk accepts, read from its settings so the page never promises less. */
export function useMinPasswordLength(): number {
  const clerk = useClerk() as { __internal_environment?: { userSettings?: { passwordSettings?: { min_length?: number } } } };
  return clerk.__internal_environment?.userSettings?.passwordSettings?.min_length || DEFAULT_MIN_PASSWORD;
}

/** How far a new password is from the minimum, with a tip for making a long one. */
export function PasswordLengthHint({ password, min }: { password: string; min: number }) {
  const missing = min - password.length;
  return (
    <div className="mt-2" aria-live="polite">
      <div aria-hidden className="h-1 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full rounded-full transition-[width] ${missing > 0 ? 'bg-saffron-500' : 'bg-emerald-500'}`} style={{ width: `${Math.min(100, (password.length / min) * 100)}%` }} />
      </div>
      <p className="mt-1.5 text-xs leading-4 text-slate-600">
        {password && missing <= 0
          ? 'Long enough.'
          : password
            ? `${missing} more ${missing === 1 ? 'character' : 'characters'}. A few words together work well.`
            : 'A few words together make a long password that is easy to remember.'}
      </p>
    </div>
  );
}

interface EmailCodeFormProps {
  /** `signup` finishes a new account, `reset` also sets a new password. */
  purpose: 'signup' | 'reset';
  email: string;
}

/** The step where the student types the code Clerk emailed. Success signs them in. */
export function EmailCodeForm({ purpose, email }: EmailCodeFormProps) {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const minPassword = useMinPasswordLength();
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [isResent, setIsResent] = useState(false);

  const verify = async () => {
    if (purpose === 'signup') {
      const result = await signUp.verifications.verifyEmailCode({ code });
      return result.error ? result : signUp.finalize();
    }
    // A code works once, so after a rejected password only the password is sent again
    if (signIn.status !== 'needs_new_password') {
      const result = await signIn.resetPasswordEmailCode.verifyCode({ code });
      if (result.error) return result;
    }
    const result = await signIn.resetPasswordEmailCode.submitPassword({ password: newPassword });
    return result.error ? result : signIn.finalize();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isChecking) return;
    setIsChecking(true);
    setError('');
    try {
      const result = await verify();
      if (!result.error) return; // Signed in: the page moves on by itself
      setError(result.error.longMessage || result.error.message || 'That code did not work. Check it and try again.');
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Check your internet and try again.');
    }
    setIsChecking(false);
  };

  const handleResend = async () => {
    setError('');
    const result = purpose === 'signup' ? await signUp.verifications.sendEmailCode() : await signIn.resetPasswordEmailCode.sendCode();
    if (result.error) setError(result.error.longMessage || result.error.message || 'We could not send a new code. Please try again.');
    else setIsResent(true);
  };

  const fieldCls = 'w-full rounded-xl border border-slate-300 bg-slate-50/60 px-4 text-slate-900 outline-none focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15 disabled:opacity-60';

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">Enter your code</h2>
        <p className="mt-1 text-sm text-slate-600">
          We sent a code to <strong className="break-all font-semibold text-slate-900">{email}</strong>. Look in spam too.
        </p>
      </div>

      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-[13px] font-semibold text-rose-800 ring-1 ring-rose-200">
          <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <div>
        <label htmlFor="email-code" className="mb-1 block text-xs font-bold text-slate-700">Code</label>
        <input
          id="email-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          autoFocus
          maxLength={8}
          disabled={isChecking}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          className={`${fieldCls} py-2.5 text-center font-display text-2xl font-extrabold tracking-[0.35em]`}
        />
      </div>

      {purpose === 'reset' && (
        <div>
          <label htmlFor="new-password" className="mb-1 block text-xs font-bold text-slate-700">New password</label>
          <input
            id="new-password"
            type="password"
            required
            minLength={minPassword}
            autoComplete="new-password"
            disabled={isChecking}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={`At least ${minPassword} characters`}
            className={`${fieldCls} py-2.5 text-base font-medium placeholder:text-slate-500`}
          />
          <PasswordLengthHint password={newPassword} min={minPassword} />
        </div>
      )}

      <button type="submit" disabled={isChecking} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] bg-brand-600 text-base font-bold text-white hover:bg-brand-700 disabled:bg-slate-500">
        {isChecking ? <><RotateCcw aria-hidden className="h-4 w-4 animate-spin" /> Checking…</> : <>Continue <ArrowRight aria-hidden className="h-4 w-4" /></>}
      </button>
      <p className="text-center text-sm text-slate-600" role="status">
        {isResent ? 'We sent a new code.' : (
          <>No code yet? <button type="button" onClick={handleResend} disabled={isChecking} className="-my-3 py-3 font-bold text-brand-700 hover:underline">Send it again</button></>
        )}
      </p>
    </form>
  );
}
