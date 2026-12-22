'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, UploadCloud } from 'lucide-react';
import type { AdminOverview } from '@/lib/admin/overview';
import { useAuth } from '@/lib/context/AuthContext';

const card = 'rounded-2xl border border-slate-200 bg-white p-5';
const WEEK = [
  ['tests', 'Tests finished'],
  ['practiceAnswers', 'Practice answers'],
  ['newStudents', 'New students'],
  ['guests', 'New guests'],
] as const;

export default function AdminDashboardPage() {
  const { can, isSuperAdmin } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    const res = await fetch('/api/admin/overview').catch(() => null);
    const data = await res?.json().catch(() => null);
    if (data?.success) setOverview(data);
    else setError(data?.error || 'The dashboard could not be loaded. Check your internet and try again.');
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const withContent = (overview?.exams || []).filter((e) => e.questions + e.mocks + e.sets + e.papers > 0);
  const empty = (overview?.exams?.length || 0) - withContent.length;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Dashboard</h1>
        {(isSuperAdmin || can('manage_questions')) && (
          <Link href="/admin/questions/import" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700">
            <UploadCloud className="h-4 w-4" aria-hidden="true" /> Upload questions
          </Link>
        )}
      </div>

      {error && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-2xl bg-rose-50 p-4 text-sm font-semibold text-rose-800">
          {error}
          <button type="button" onClick={load} className="min-h-10 rounded-xl border border-rose-300 bg-white px-4">Try again</button>
        </div>
      )}
      {!overview && !error && <p role="status" className="py-10 text-sm text-slate-600">Loading the dashboard...</p>}

      {overview && (
        <>
          <section aria-labelledby="todo-title" className="space-y-3">
            <h2 id="todo-title" className="font-display text-lg font-bold text-slate-900">To do</h2>
            {overview.tasks.length === 0 ? (
              <p className={`${card} flex items-center gap-2 text-sm text-slate-700`}>
                <CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" /> Nothing is waiting for you.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200">
                {overview.tasks.map((t) => (
                  <li key={t.id}>
                    <Link href={t.href} className="flex min-h-14 items-center gap-4 bg-white px-4 py-3 hover:bg-slate-50 sm:px-5">
                      <span className={`min-w-12 rounded-lg px-2 py-1 text-center text-sm font-bold tabular-nums ${t.urgent ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-800'}`}>
                        {t.count.toLocaleString('en-IN')}
                      </span>
                      <span className="flex-1 text-sm font-semibold text-slate-900">{t.label}</span>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {overview.week && (
            <section aria-labelledby="week-title" className="space-y-3">
              <h2 id="week-title" className="font-display text-lg font-bold text-slate-900">Students in the last 7 days</h2>
              <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {WEEK.map(([key, label]) => (
                  <div key={key} className={card}>
                    <dt className="text-sm text-slate-600">{label}</dt>
                    <dd className="mt-1 font-display text-2xl font-bold text-slate-900">{overview.week![key].toLocaleString('en-IN')}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {overview.exams && (
            <section aria-labelledby="exams-title" className="space-y-3">
              <div>
                <h2 id="exams-title" className="font-display text-lg font-bold text-slate-900">What students can use now</h2>
                <p className="text-sm text-slate-600">Published content in each exam.</p>
              </div>
              {withContent.length > 0 && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="bg-slate-50 text-slate-600">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-semibold">Exam</th>
                        {['Questions', 'Mock tests', 'Practice sets', 'PYQ papers'].map((h) => (
                          <th key={h} scope="col" className="px-4 py-3 text-right font-semibold">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {withContent.map((e) => (
                        <tr key={e.id}>
                          <th scope="row" className="px-4 py-3 font-semibold">
                            <Link href={`/admin/questions?exam=${e.id}`} className="text-brand-700 hover:underline">{e.name}</Link>
                          </th>
                          {[e.questions, e.mocks, e.sets, e.papers].map((n, i) => (
                            <td key={i} className={`px-4 py-3 text-right tabular-nums ${n ? 'text-slate-900' : 'text-slate-500'}`}>{n.toLocaleString('en-IN')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {empty > 0 && <p className="text-sm text-slate-600">{empty} {empty === 1 ? 'exam has' : 'exams have'} nothing published yet.</p>}
            </section>
          )}
        </>
      )}
    </div>
  );
}
