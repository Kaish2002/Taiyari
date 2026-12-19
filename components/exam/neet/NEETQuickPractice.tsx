'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, Layers, Target, Zap } from 'lucide-react';

export const NEETQuickPractice: React.FC = () => {
  return (
    <section
      id="quick-practice-section"
      className="scroll-mt-20 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-6"
    >
      <div className="space-y-2 max-w-2xl">
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold uppercase tracking-wider">
          <Target className="w-3.5 h-3.5 text-emerald-600" />
          <span>Interactive Practice & Topic Drills</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900">
          NEET UG Topic-Wise Practice & Practice Sets
        </h2>
        <p className="text-xs sm:text-sm text-slate-600">
          Launch custom Physics, Chemistry, Botany, and Zoology topic drills or solve curated practice sets with instant solutions.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <Link
          href="/practice-sets?exam=neet"
          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-1.5"
        >
          <Layers className="w-3.5 h-3.5 text-brand-600" />
          <span>NEET Practice Sets</span>
        </Link>
        <Link
          href="/pyqs/practice?exam=neet"
          className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Start Topic Drill</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </section>
  );
};

export default NEETQuickPractice;
