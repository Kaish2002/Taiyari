'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Zap, 
  FileText, 
  Award, 
  Sparkles, 
  ShieldCheck,
  Building2
} from 'lucide-react';

export const SSCCTA: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-8 md:p-12 shadow-xl border border-slate-800">
      <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-3xl mx-auto text-center space-y-6">
        
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
          <Building2 className="w-3.5 h-3.5 text-indigo-400" />
          <span>Launch Your Central Government Career</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-tight">
          Ready to Crack SSC CGL, CHSL, MTS & GD?
        </h2>

        <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
          Master Quantitative Aptitude, Logical Reasoning, English Comprehension, General Awareness, and Computer Knowledge with authentic multi-shift PYQs and live CBT mock tests.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
          <button
            onClick={() => scrollTo('exam-cards-section')}
            className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm sm:text-base shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>Explore All 9 SSC Hubs</span>
          </button>

          <button
            onClick={() => scrollTo('ssc-pyqs-section')}
            className="px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 shadow-xs"
          >
            <FileText className="w-4 h-4 text-indigo-400" />
            <span>Practice 2021–2025 PYQs</span>
          </button>

          <Link
            href="/mock-tests"
            className="px-5 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 shadow-md shadow-amber-500/20"
          >
            <Award className="w-4 h-4 text-slate-950" />
            <span>Attempt CBT Mock Tests</span>
          </Link>
        </div>

        <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> 100% Official SSC Pattern Mapped
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-400" /> Tier-I & Tier-II Multi-Stage Simulation
          </span>
          <span className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-amber-400" /> Central Ministries & Armed Forces
          </span>
        </div>

      </div>
    </section>
  );
};

export default SSCCTA;
