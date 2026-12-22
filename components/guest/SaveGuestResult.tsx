'use client';

import React, { useState } from 'react';

/** Shown to guests above their result: keep it in an account, or by private link. */
export function SaveGuestResult({ url, onSignUp }: { url: string; onSignUp: () => void }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const link = typeof window === 'undefined' ? url : `${window.location.origin}${url}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setState('copied');
    } catch {
      setState('failed');
    }
  };

  return (
    <section aria-labelledby="save-result-title" className="flex flex-col gap-4 rounded-3xl border border-brand-200 bg-brand-50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
      <div>
        <h2 id="save-result-title" className="font-display text-lg font-bold text-slate-900">Keep this result</h2>
        <p className="mt-1 text-sm text-slate-700">Create a free account to save it, or copy the private link. Anyone with the link can see this result.</p>
        {state === 'failed' && <p className="mt-2 break-all text-sm text-slate-900">{link}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">
        <button type="button" onClick={onSignUp} className="min-h-11 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700">
          Save to an account
        </button>
        <button type="button" onClick={copy} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 hover:bg-slate-50">
          {state === 'copied' ? 'Link copied' : 'Copy private link'}
        </button>
      </div>
    </section>
  );
}
