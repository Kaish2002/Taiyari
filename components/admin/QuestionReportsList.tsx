'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils/formatters';
import { REPORT_REASONS } from '@/lib/questions/reportReasons';

interface QuestionReport {
  id: string;
  report_type: string;
  details: string;
  status: string;
  seen_in: string | null;
  seen_position: number | null;
  created_at: string;
  question: { id: string; admin_code: string; question_text: string; exam: { name: string } | null } | null;
}

/** Mistakes reported by students, with the real question number to find and correct them. */
export function QuestionReportsList() {
  const [showDone, setShowDone] = useState(false);
  const [reports, setReports] = useState<QuestionReport[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setReports(null);
    setError('');
    const res = await fetch(`/api/admin/question-reports?status=${showDone ? 'resolved' : 'open'}`).catch(() => null);
    const data = await res?.json().catch(() => null);
    setReports(data?.reports || []);
    setTotal(data?.total || 0);
    if (!data?.success) setError(data?.error || 'Could not load the question reports.');
  }, [showDone]);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: string, status: string) => {
    const res = await fetch('/api/admin/question-reports', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!data?.success) {
      setError(data?.error || 'The report could not be updated.');
      return;
    }
    setReports((list) => (list || []).filter((r) => r.id !== id));
    setTotal((n) => n - 1);
  };

  return (
    <section className="space-y-4" aria-labelledby="question-reports-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="question-reports-title" className="text-lg font-extrabold text-slate-900">
          Question reports{reports ? ` (${total})` : ''}
        </h2>
        <button type="button" onClick={() => setShowDone(!showDone)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50">
          {showDone ? 'Show open reports' : 'Show finished reports'}
        </button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">{error}</p>}
      {!reports ? (
        <p className="py-6 text-sm text-slate-500">Loading question reports...</p>
      ) : reports.length === 0 ? (
        !error && <p className="rounded-2xl bg-slate-50 p-6 text-sm text-slate-500">No {showDone ? 'finished' : 'open'} question reports.</p>
      ) : (
        <ul className="space-y-3">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 space-y-1.5 text-sm">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  {r.question && (
                    <Link href={`/admin/questions?search=${encodeURIComponent(r.question.admin_code)}`} className="rounded-lg bg-brand-50 px-2.5 py-1 font-mono font-bold text-brand-700 hover:underline">
                      {r.question.admin_code}
                    </Link>
                  )}
                  <span className="font-bold text-slate-900">
                    {REPORT_REASONS.find((x) => x.value === r.report_type)?.label || r.report_type}
                  </span>
                  <span className="text-slate-500">{formatDate(r.created_at)}</span>
                </p>
                <p className="text-slate-500">
                  {[r.question?.exam?.name, r.seen_position && `Q${r.seen_position}`, r.seen_in].filter(Boolean).join(' · ')}
                </p>
                {r.question && <p className="line-clamp-2 text-slate-700">{r.question.question_text}</p>}
                {r.details && <p className="whitespace-pre-line rounded-xl bg-slate-50 p-3 text-slate-800">{r.details}</p>}
              </div>
              <div className="flex shrink-0 gap-2">
                {showDone ? (
                  <button type="button" onClick={() => setStatus(r.id, 'open')} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700">Reopen</button>
                ) : (
                  <>
                    <button type="button" onClick={() => setStatus(r.id, 'resolved')} className="rounded-xl bg-emerald-700 px-3 py-2 text-sm font-bold text-white">Fixed</button>
                    <button type="button" onClick={() => setStatus(r.id, 'rejected')} className="rounded-xl border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700">Not an error</button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
