'use client';

import React from 'react';
import Link from 'next/link';
import { Play, Sparkles } from 'lucide-react';
import { MockTest } from '@/lib/types';

interface MobileMockCardProps {
  test: MockTest;
  targetExamName?: string;
  isPersonalizedMode?: boolean;
}

export const MobileMockCard: React.FC<MobileMockCardProps> = ({
  test,
  targetExamName,
  isPersonalizedMode,
}) => {
  const examLabel =
    test.exam?.name || (isPersonalizedMode && targetExamName ? targetExamName : 'All-India CBT Mock');

  return (
    <div className="clay-card h-full p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs flex flex-col justify-between space-y-3">
      <div className="space-y-2">
        {/* Top Badges Row */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md truncate">
            <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />
            <span className="truncate">{examLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
            <span>CBT Active</span>
          </span>
        </div>

        {/* Test Title */}
        <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug pt-0.5">
          {test.title}
        </h3>

        {/* Duration & Marks Strip */}
        <div className="flex items-center gap-3 text-xs text-slate-600 font-semibold bg-slate-50 border border-slate-100 px-3 py-1.5 rounded-xl">
          <span>⏱️ {test.duration_minutes || 60} Mins</span>
          <span className="text-slate-300">•</span>
          <span>🎯 {test.total_marks || 200} Marks</span>
        </div>
      </div>

      {/* Primary CTA Button */}
      <Link
        href={`/mock-tests/${test.id}`}
        className="w-full min-h-[42px] rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 active:from-amber-500 active:to-orange-500 text-slate-950 font-black text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-amber-500/25 group"
      >
        <span>Take Mock Test</span>
        <Play className="w-3.5 h-3.5 fill-slate-950 group-hover:scale-110 transition-transform" />
      </Link>
    </div>
  );
};

export default MobileMockCard;
