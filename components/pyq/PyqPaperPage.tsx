'use client';

import React, { useCallback, useState } from 'react';
import Link from 'next/link';
import { Download, PlayCircle } from 'lucide-react';
import { PdfPages } from '@/components/pdf/PdfPages';
import { PAPER_PDFS, type PaperPdfKind, type PaperView } from '@/lib/pyq/paperPdfs';

interface PyqPaperPageProps {
  paperId: string;
  slug: string;
  title: string;
  examName: string;
  kinds: PaperPdfKind[];
  hasQuestions: boolean;
  allowDownload: boolean;
  initialView: PaperView;
  /** The paper as separate questions with solutions, when it has them. */
  children?: React.ReactNode;
}

/** One PYQ paper: the student chooses the PDF without or with solutions, the questions, or a timed test. */
export function PyqPaperPage({ paperId, slug, title, examName, kinds, hasQuestions, allowDownload, initialView, children }: PyqPaperPageProps) {
  const [view, setView] = useState<PaperView>(initialView);
  const views: Array<{ id: PaperView; label: string }> = [
    ...kinds.map((k) => ({ id: k, label: PAPER_PDFS[k].label })),
    ...(hasQuestions ? [{ id: 'questions' as const, label: 'Question by question' }] : []),
  ];
  const file = `/api/pyq/download/${paperId}`;

  const show = (next: PaperView) => {
    setView(next);
    // The address follows, so the link can be shared; the page itself stays
    window.history.replaceState(null, '', `/pyqs/${slug}?view=${next}`);
  };
  const loadUrl = useCallback(async () => {
    const res = await fetch(`${file}?type=${view}&format=json&view=1`);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.downloadUrl) throw new Error(data?.error || `HTTP ${res.status}`);
    return data.downloadUrl as string;
  }, [file, view]);

  return (
    <div className="bg-slate-50">
      <div className="mx-auto max-w-5xl space-y-4 px-4 pt-6 sm:px-6 print:hidden">
        <div>
          <p className="text-sm font-semibold text-slate-600">
            <Link href="/pyqs" className="underline">PYQ papers</Link>, {examName}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">{title}</h1>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {views.length > 1 ? (
            <div role="group" aria-label="How to view this paper" className="flex flex-wrap gap-2">
              {views.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={view === v.id}
                  onClick={() => show(v.id)}
                  className={`min-h-11 rounded-xl px-4 text-sm font-bold ${view === v.id ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100'}`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm font-semibold text-slate-700">{views[0]?.label}</p>
          )}
          {hasQuestions && (
            <Link href={`/pyqs/${slug}/attempt`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700">
              <PlayCircle className="h-4 w-4" aria-hidden="true" /> Take it as a timed test
            </Link>
          )}
        </div>
      </div>

      {view === 'questions' ? (
        children
      ) : (
        <div className="mx-auto max-w-5xl px-2 py-4 sm:px-6">
          <PdfPages key={view} loadUrl={loadUrl} title={PAPER_PDFS[view].label}>
            {allowDownload && (
              <a href={`${file}?type=${view}`} aria-label="Download this PDF" className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-700">
                <Download className="h-5 w-5" aria-hidden="true" />
              </a>
            )}
          </PdfPages>
        </div>
      )}
    </div>
  );
}
