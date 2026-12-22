'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { startGuest } from '@/lib/guest/guestClient';

interface GuestStartDialogProps {
  open: boolean;
  onClose: () => void;
  /** Called once the guest session exists. */
  onStart: () => void;
  onSignIn: () => void;
  title?: string;
}

/** Asks for a name (and an email if they like) so a visitor can start without an account. */
export function GuestStartDialog({ open, onClose, onStart, onSignIn, title = 'Start now' }: GuestStartDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [isStarting, setIsStarting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open) dialog.current?.close();
  }, [open]);

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsStarting(true);
    setError('');
    try {
      await startGuest(name, email);
      onStart();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsStarting(false);
    }
  };

  const field = 'mt-1 w-full rounded-xl border border-slate-300 px-3 py-3 text-base font-normal text-slate-900';
  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(e) => e.target === dialog.current && dialog.current?.close()}
      aria-labelledby="guest-start-title"
      className="w-[min(26rem,calc(100vw-2rem))] rounded-2xl p-0 text-left text-slate-900 shadow-xl backdrop:bg-slate-900/60"
    >
      <form onSubmit={start} className="space-y-4 p-6">
        <div>
          <h2 id="guest-start-title" className="font-display text-xl font-bold">{title}</h2>
          <p className="mt-1 text-sm text-slate-600">No account needed. You can save your results to one later.</p>
        </div>
        <label className="block text-sm font-semibold text-slate-700">
          Your name
          <input required maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={field} />
        </label>
        <label className="block text-sm font-semibold text-slate-700">
          Email (optional)
          <input type="email" maxLength={254} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={field} />
        </label>
        {error && <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>}
        <button type="submit" disabled={isStarting || !name.trim()} className="w-full rounded-xl bg-brand-600 px-4 py-3 text-base font-bold text-white hover:bg-brand-700 disabled:opacity-60">
          {isStarting ? 'Starting...' : 'Start'}
        </button>
        <button type="button" onClick={onSignIn} className="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50">
          I have an account
        </button>
        <p className="text-xs text-slate-500">
          By starting you agree to our <Link href="/terms" className="underline">Terms</Link> and{' '}
          <Link href="/privacy-policy" className="underline">Privacy Policy</Link>.
        </p>
      </form>
    </dialog>
  );
}
