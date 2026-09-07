'use client';

import React from 'react';
import Link from 'next/link';
import { Award, ExternalLink, ArrowRight, CheckCircle, Calendar, Sparkles } from 'lucide-react';
import { ExamResultItem, getLatestDeclaredResults } from '@/lib/data/resultsData';

export type { ExamResultItem };

interface LiveResultUpdateProps {
  results?: ExamResultItem[];
  className?: string;
  compact?: boolean;
}

export const LiveResultUpdate: React.FC<LiveResultUpdateProps> = ({
  results,
  className = '',
  compact = false,
}) => {
  // Dynamically resolve declared results, sorted newest first
  const declaredResults = React.useMemo(() => {
    const list = results && results.length > 0 ? results : getLatestDeclaredResults(4);
    return list
      .filter((r) => r.status === 'declared')
      .sort((a, b) => new Date(b.declaredDate).getTime() - new Date(a.declaredDate).getTime())
      .slice(0, 4);
  }, [results]);

  if (!declaredResults || declaredResults.length === 0) {
    return null;
  }

  const primaryResult = declaredResults[0];
  const secondaryResults = declaredResults.slice(1, 4);

  if (compact) {
    // ───────────────────────────────────────────────────────────
    // MOBILE / COMPACT VIEW (Clean vertical stack, zero overflow)
    // ───────────────────────────────────────────────────────────
    return (
      <div className={`space-y-3 ${className}`}>
        {/* Header Label */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center space-x-1.5 text-amber-800 text-[11px] font-black uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>LIVE RESULT UPDATES</span>
          </div>
          <Link href="/results" className="text-[11px] font-bold text-amber-800 hover:underline">
            All Results ({declaredResults.length}) →
          </Link>
        </div>

        {/* Primary Latest Result Card (Approved Design) */}
        <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/90 shadow-2xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-100/90 px-2 py-0.5 rounded-md border border-amber-200/60">
              Latest Declared
            </span>
            <span className="text-[10px] font-semibold text-slate-500">
              {primaryResult.declaredDateFormatted}
            </span>
          </div>

          <div>
            <h4 className="text-sm font-black text-slate-900 leading-snug break-words">
              {primaryResult.resultTitle}
            </h4>
            <p className="text-[11px] text-slate-600 mt-1 leading-relaxed line-clamp-2">
              {primaryResult.description}
            </p>
          </div>

          <div className="pt-1 flex items-center gap-2">
            <Link
              href={primaryResult.resultUrl}
              className="flex-1 min-h-[38px] py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-2xs"
            >
              <span>View Result & Cut-off</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
            {primaryResult.officialUrl && (
              <a
                href={primaryResult.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 min-h-[38px] min-w-[38px] rounded-xl bg-white hover:bg-amber-100 text-amber-800 border border-amber-200/80 transition-colors flex items-center justify-center"
                title="Official Authority Portal"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Secondary Recent Declared Results (Vertical Stack) */}
        {secondaryResults.length > 0 && (
          <div className="space-y-2 pt-0.5">
            {secondaryResults.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2 py-0.5 rounded">
                    Declared
                  </span>
                  <span className="text-slate-400 font-medium">
                    {item.declaredDateFormatted}
                  </span>
                </div>

                <div>
                  <h5 className="text-xs font-bold text-slate-900 leading-snug break-words">
                    {item.resultTitle}
                  </h5>
                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                    {item.stage}
                  </p>
                </div>

                <div className="pt-0.5 flex items-center justify-between gap-2 border-t border-slate-100">
                  <Link
                    href={item.resultUrl}
                    className="text-xs font-bold text-amber-800 hover:text-amber-900 inline-flex items-center space-x-1"
                  >
                    <span>View Result & Cut-off</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                  {item.officialUrl && (
                    <a
                      href={item.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] text-slate-400 hover:text-slate-600 inline-flex items-center gap-0.5"
                    >
                      <span>Portal</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ───────────────────────────────────────────────────────────
  // DESKTOP / TABLET VIEW (Wide featured banner + recent row)
  // ───────────────────────────────────────────────────────────
  return (
    <section className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4 ${className}`}>
      {/* 1. Main Featured Banner for Most Recent Declared Result (Approved Visual Design) */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-amber-50/80 via-white to-amber-50/40 border border-amber-200/90 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            {/* Top Badges */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300/80 text-xs font-black uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>LIVE RESULT UPDATE</span>
              </span>

              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>Declared</span>
              </span>

              <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Declared on {primaryResult.declaredDateFormatted}</span>
              </span>
            </div>

            {/* Title & Headline */}
            <div>
              <h3 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                {primaryResult.resultTitle}
              </h3>
              <p className="text-xs font-bold text-amber-800 mt-0.5">
                {primaryResult.examName} • {primaryResult.stage}
              </p>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-1.5">
                {primaryResult.description}
              </p>
            </div>

            {/* Quick Meta Indicators */}
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200 shadow-2xs">
                🎯 Category-wise Cut-offs Out
              </span>
              <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200 shadow-2xs">
                📄 Roll Number Merit List PDF
              </span>
              <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200 shadow-2xs">
                📊 Individual Scorecards Active
              </span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0 min-w-[210px]">
            <Link
              href={primaryResult.resultUrl}
              className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-slate-950 font-black text-xs sm:text-sm text-center transition-all flex items-center justify-center space-x-2 shadow-md shadow-amber-500/20"
            >
              <span>View Result & Cut-off</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            {primaryResult.officialUrl && (
              <a
                href={primaryResult.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 active:bg-slate-100 text-slate-700 border border-slate-200 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-2xs"
              >
                <span>Official Authority Portal</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* 2. Other Recent Declared Results (Sub-grid with 2-3 clean cards) */}
      {secondaryResults.length > 0 && (
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between px-1">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 text-amber-500" />
              <span>Other Recent Declared Results</span>
            </h4>
            <Link
              href="/results"
              className="text-xs font-bold text-amber-800 hover:text-amber-900 transition-colors"
            >
              View All Declared Results →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {secondaryResults.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:border-amber-400 transition-all flex flex-col justify-between space-y-3 group"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60">
                      Declared
                    </span>
                    <span className="text-slate-400 font-medium">
                      {item.declaredDateFormatted}
                    </span>
                  </div>

                  <h5 className="text-sm font-bold text-slate-900 group-hover:text-amber-900 transition-colors line-clamp-1">
                    {item.resultTitle}
                  </h5>

                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <Link
                    href={item.resultUrl}
                    className="text-xs font-bold text-amber-800 hover:text-amber-900 inline-flex items-center space-x-1"
                  >
                    <span>View Result & Cut-off</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>

                  {item.officialUrl && (
                    <a
                      href={item.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-slate-400 hover:text-slate-600 p-1"
                      title="Official Authority Portal"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default LiveResultUpdate;
