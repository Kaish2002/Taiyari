'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Zap, 
  FileText, 
  Award, 
  ArrowRight, 
  Sparkles, 
  ShieldCheck,
  GraduationCap
} from 'lucide-react';

export const CUETCTA: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white p-8 md:p-12 shadow-xl border border-slate-800">
      {/* Background radial glow */}
      <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -mb-10 -ml-10 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-3xl mx-auto text-center space-y-6">
        
        <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
          <GraduationCap className="w-3.5 h-3.5 text-indigo-400" />
          <span>Secure Your Central University Admission</span>
        </div>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white leading-tight">
          Ready to Ace CUET UG with High Percentiles?
        </h2>

        <p className="text-sm sm:text-base text-slate-300 max-w-xl mx-auto leading-relaxed">
          Practice thousands of NCERT-aligned Domain questions, Language comprehension drills, General Aptitude reasoning sets, and full-length computerized CBT mocks on TaiyariBook.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
          <button
            onClick={() => scrollTo('subject-explorer-section')}
            className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm sm:text-base shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
          >
            <Zap className="w-4 h-4 fill-white" />
            <span>Start Practicing 37 Subjects</span>
          </button>

          <button
            onClick={() => scrollTo('pyqs-section')}
            className="px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 shadow-xs"
          >
            <FileText className="w-4 h-4 text-indigo-400" />
            <span>Explore 2022-2025 PYQs</span>
          </button>

          <Link
            href="/mock-tests"
            className="px-5 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 shadow-md shadow-amber-500/20"
          >
            <Award className="w-4 h-4 text-slate-950" />
            <span>Full CBT Mock Series</span>
          </Link>
        </div>

        <div className="pt-4 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400 font-medium">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-400" /> 100% NCERT & NTA Syllabus Mapped
          </span>
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-indigo-400" /> +5 / -1 Exam Simulation
          </span>
          <span className="flex items-center gap-1.5">
            <GraduationCap className="w-4 h-4 text-amber-400" /> Central University Mapping
          </span>
        </div>

      </div>
    </section>
  );
};

export default CUETCTA;
