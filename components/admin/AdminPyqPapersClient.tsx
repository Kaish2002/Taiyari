'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Plus, Search } from 'lucide-react';
import { PyqPaperForm, paperApi } from '@/components/admin/PyqPaperForm';
import { PAPER_PDFS, paperPdfKinds } from '@/lib/pyq/paperPdfs';

interface Paper {
  id: string;
  admin_code?: string | null;
  title: string;
  slug: string;
  year: number | null;
  shift: string | null;
  tier: string | null;
  status: string;
  pdf_storage_path: string | null;
  question_pdf_path: string | null;
  question_pdf_path_hi: string | null;
  exam_date: string | null;
  allow_download: boolean;
  exam: { id: string; name: string; slug: string } | null;
  questions: Array<{ count: number }>;
  drafts: Array<{ count: number }>;
}

const field = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900';
const plainButton = 'inline-flex min-h-10 items-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50';
const button = `${plainButton} text-slate-800`;

/** Every previous year paper: check its questions, publish it or take it offline. */
export function AdminPyqPapersClient() {
  const searchParams = useSearchParams();
  const [papers, setPapers] = useState<Paper[] | null>(null);
  const [exam, setExam] = useState(searchParams.get('exam') || searchParams.get('examId') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  /** null: closed, 'new': adding */
  const [editing, setEditing] = useState<Paper | 'new' | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/pyq/papers').catch(() => null);
    const data = await res?.json().catch(() => null);
    if (data?.success) setPapers(data.papers);
    else setMessage({ text: data?.error || 'The papers could not be loaded. Check your internet and reload the page.', isError: true });
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const exams = useMemo(() => {
    const byId = new Map((papers || []).flatMap((p) => (p.exam ? [[p.exam.id, p.exam] as const] : [])));
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [papers]);
  const words = search.trim().toLowerCase();
  const shown = (papers || []).filter(
    (p) =>
      (!exam || p.exam?.id === exam || p.exam?.slug === exam) &&
      (!status || p.status === status) &&
      (!words || [p.title, p.admin_code, p.year, p.shift].some((v) => String(v ?? '').toLowerCase().includes(words)))
  );

  const run = async (paper: Paper, action: () => Promise<string>) => {
    setBusyId(paper.id);
    setMessage(null);
    try {
      setMessage({ text: await action(), isError: false });
      await load();
    } catch (err) {
      setMessage({ text: err instanceof Error ? err.message : 'That did not work. Please try again.', isError: true });
    } finally {
      setBusyId(null);
    }
  };

  const setLive = (paper: Paper, live: boolean) =>
    run(paper, async () => {
      const res = await fetch('/api/admin/content/bulk-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: live ? 'publish' : 'unpublish', paperId: paper.id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) throw new Error(data?.error || 'The paper could not be changed. Please try again.');
      return live ? `${paper.title} is live now.` : `${paper.title} is offline now.`;
    });

  const remove = (paper: Paper) => {
    if (!window.confirm(`Delete "${paper.title}"? Its questions stay in the question bank.`)) return;
    run(paper, async () => {
      await paperApi({ action: 'delete', id: paper.id });
      return `${paper.title} was deleted. Its questions are still in the question bank.`;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold text-slate-900">PYQ papers</h1>
        <button type="button" onClick={() => setEditing('new')} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700">
          <Plus className="h-4 w-4" aria-hidden="true" /> Add a paper
        </button>
      </div>

      {message && (
        <p role={message.isError ? 'alert' : 'status'} className={`rounded-xl p-4 text-sm font-semibold ${message.isError ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-900'}`}>
          {message.text}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-500" aria-hidden="true" />
          <input aria-label="Search papers" placeholder="Title, year or paper number (B12)" value={search} onChange={(e) => setSearch(e.target.value)} className={`${field} pl-9`} />
        </div>
        <select aria-label="Exam" value={exams.find((e) => e.id === exam || e.slug === exam)?.id || ''} onChange={(e) => setExam(e.target.value)} className={field}>
          <option value="">All exams</option>
          {exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={field}>
          <option value="">Live and draft</option>
          <option value="published">Live</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {!papers ? (
        !message?.isError && <p role="status" className="py-10 text-sm text-slate-600">Loading PYQ papers...</p>
      ) : shown.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 p-8 text-center text-sm text-slate-700">
          {papers.length === 0 ? 'No papers yet. Add the first one.' : 'No papers match. Change the filters or the search.'}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
          {shown.map((p) => {
            const count = p.questions?.[0]?.count ?? 0;
            const isLive = p.status === 'published';
            const drafts = isLive ? p.drafts?.[0]?.count ?? 0 : 0;
            const kinds = paperPdfKinds(p);
            const isBusy = busyId === p.id;
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4 sm:px-5">
                <div className="min-w-0 flex-[1_1_280px] space-y-1">
                  <p className="font-semibold text-slate-900">{p.title}</p>
                  <p className="text-sm text-slate-600">
                    <span className={`mr-2 rounded-md px-2 py-0.5 text-xs font-bold ${isLive ? 'bg-emerald-100 text-emerald-900' : 'bg-amber-100 text-amber-900'}`}>{isLive ? 'Live' : 'Draft'}</span>
                    {[p.admin_code, p.exam?.name, p.year, p.exam_date, p.shift, `${count} ${count === 1 ? 'question' : 'questions'}`, !p.allow_download && 'read online only'].filter(Boolean).join(', ')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={isBusy} onClick={() => setEditing(p)} className={button}>Change</button>
                  {kinds.map((k) => (
                    <a key={k} href={`/api/admin/pdf/download?paperId=${p.id}&type=${k}`} target="_blank" rel="noopener noreferrer" className={button}>{PAPER_PDFS[k].label}</a>
                  ))}
                  {count > 0 && <Link href={`/admin/questions?paper=${p.id}`} className={button}>Questions</Link>}
                  <Link href={`/admin/questions/import?type=pyq&examId=${p.exam?.id || ''}&paper=${p.id}`} className={button}>Add questions</Link>
                  {isLive && <a href={`/pyqs/${p.slug}`} target="_blank" rel="noopener noreferrer" className={button}>See it live</a>}
                  {drafts > 0 && (
                    <button type="button" disabled={isBusy} onClick={() => setLive(p, true)} className={button}>Publish {drafts} new {drafts === 1 ? 'question' : 'questions'}</button>
                  )}
                  <button type="button" disabled={isBusy} onClick={() => setLive(p, !isLive)} className={isLive ? button : 'inline-flex min-h-10 items-center rounded-xl bg-emerald-700 px-4 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50'}>
                    {isBusy ? 'Working...' : isLive ? 'Take offline' : 'Publish'}
                  </button>
                  <button type="button" disabled={isBusy} onClick={() => remove(p)} className={`${plainButton} text-rose-700`}>Delete</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && (
        <PyqPaperForm
          paper={editing === 'new' ? null : editing}
          onClose={() => {
            setEditing(null);
            load();
          }}
          onSaved={(text) => {
            setEditing(null);
            setMessage({ text, isError: false });
            load();
          }}
        />
      )}

      <p className="text-sm text-slate-600">
        Papers read by the earlier PDF import, with their source files:{' '}
        <Link href="/admin/pyqs/manage" className="font-semibold text-brand-700 underline">earlier PDF imports</Link>
      </p>
    </div>
  );
}
