import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Award, Calendar, CheckCircle2, ArrowRight, ExternalLink } from 'lucide-react';
import { getLatestDeclaredResults } from '@/lib/data/resultsData';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

export const metadata: Metadata = constructMetadata({
  title: 'Latest Declared Examination Results, Cut-off Marks & Merit Lists',
  description:
    'Check official declared competitive exam results, category-wise cut-off percentiles, scorecards, and roll-number wise qualified candidate merit lists for SSC, Banking, Railways, and UPSC on TaiyariBook.',
  canonicalPath: '/results',
  keywords: [
    'Government Exam Results 2026',
    'Sarkari Result',
    'SSC CGL Result',
    'IBPS PO Prelims Result',
    'RRB NTPC CBT 1 Result',
    'Cut-off Marks and Merit List',
  ],
});

export default function ResultsIndexPage() {
  const declaredResults = getLatestDeclaredResults(10);
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Results', url: '/results' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold uppercase tracking-wider mb-2">
            <Award className="w-3.5 h-3.5 text-amber-600" />
            <span>Government Exam Results</span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">
            Latest Declared Examination Results
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Official declared examination results, category-wise cut-off marks, scorecards, and merit lists.
          </p>
        </div>

        <div className="space-y-4">
          {declaredResults.map((result) => (
            <div
              key={result.id}
              className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-sm hover:border-amber-400 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-xl">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Declared</span>
                  </span>
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    <span>{result.declaredDateFormatted}</span>
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900">{result.resultTitle}</h2>
                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                  {result.description}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={result.resultUrl}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-xs inline-flex items-center space-x-1.5"
                >
                  <span>View Result & Cut-off</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
    </>
  );
}
