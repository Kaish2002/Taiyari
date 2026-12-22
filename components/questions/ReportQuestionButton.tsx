'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Flag } from 'lucide-react';
import { REPORT_REASONS } from '@/lib/questions/reportReasons';

interface ReportQuestionButtonProps {
  questionId: string;
  /** The question's number in the student's own test or practice. */
  position: number;
  /** Where the student sees it, e.g. the name of the mock test. */
  seenIn: string;
}

/** Lets a student report a mistake. Works without an account. */
export function ReportQuestionButton({ questionId, position, seenIn }: ReportQuestionButtonProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  // The button stays on screen while the student moves to another question
  useEffect(() => {
    dialog.current?.close();
    setReason('');
    setDetails('');
    setState('idle');
    setError('');
  }, [questionId]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setState('sending');
    setError('');
    const res = await fetch('/api/question-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question_id: questionId, position, seen_in: seenIn, reason, details }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (data?.success) {
      setState('sent');
    } else {
      setState('idle');
      setError(data?.error || 'The report could not be sent. Check your connection and try again.');
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
      >
        <Flag className="h-3.5 w-3.5" aria-hidden="true" />
        {state === 'sent' ? 'Reported' : 'Report'}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`report-title-${questionId}`}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="w-[min(28rem,calc(100vw-2rem))] rounded-2xl p-0 text-left text-slate-900 shadow-xl backdrop:bg-slate-900/60"
      >
        {state === 'sent' ? (
          <div className="space-y-4 p-6">
            <h2 id={`report-title-${questionId}`} className="text-lg font-bold">Thank you</h2>
            <p className="text-sm text-slate-600">We will check question {position}.</p>
            <button type="button" onClick={() => dialog.current?.close()} className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white">
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={send} className="space-y-4 p-6">
            <h2 id={`report-title-${questionId}`} className="text-lg font-bold">Report question {position}</h2>
            <fieldset className="space-y-1">
              <legend className="mb-1 text-sm font-semibold text-slate-700">What is wrong?</legend>
              {REPORT_REASONS.map((r) => (
                <label key={r.value} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm hover:bg-slate-50">
                  <input type="radio" name={`reason-${questionId}`} required checked={reason === r.value} onChange={() => setReason(r.value)} />
                  {r.label}
                </label>
              ))}
            </fieldset>
            <label className="block text-sm font-semibold text-slate-700">
              Details (optional)
              <textarea
                rows={3}
                maxLength={1000}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 p-3 text-sm font-normal"
              />
            </label>
            {error && <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => dialog.current?.close()} className="flex-1 rounded-xl border border-slate-300 px-4 py-3 text-sm font-bold text-slate-700">
                Cancel
              </button>
              <button type="submit" disabled={state === 'sending'} className="flex-1 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white disabled:opacity-60">
                {state === 'sending' ? 'Sending...' : 'Send report'}
              </button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
