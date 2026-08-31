'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Stethoscope, 
  ChevronRight, 
  Zap, 
  FileText, 
  Clock, 
  Award, 
  CheckCircle2, 
  Sparkles, 
  Layers,
  ArrowRight,
  ShieldCheck,
  Play
} from 'lucide-react';
import { NEET_OFFICIAL_CONSTANTS } from './neetData';

export const NEETHero: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-950 via-slate-900 to-indigo-950 text-white pt-10 pb-14 lg:pt-14 lg:pb-18">
      {/* Subtle Grid Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:28px_28px] opacity-15 pointer-events-none" />
      
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-400">
          <Link href="/" className="hover:text-white transition-colors">Home</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <Link href="/exams" className="hover:text-white transition-colors">Exams</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="text-indigo-400 font-medium">Medical Entrances</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />
          <span className="text-white font-semibold truncate">NEET UG 2026</span>
        </nav>

        {/* 2-Column Hero Grid on Desktop, Stacked on Mobile */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* LEFT COLUMN: Title & Details (7 Cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-bold uppercase tracking-wider backdrop-blur-md">
              <Stethoscope className="w-4 h-4 text-indigo-400" />
              <span>National Testing Agency (NTA) • Medical Entrance</span>
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-white">
              NEET UG 2026
            </h1>

            <p className="text-base sm:text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-200 via-sky-100 to-amber-300">
              &ldquo;Prepare Smarter. Practice Better. Score Higher.&rdquo;
            </p>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              National Eligibility cum Entrance Test (UG) for admission to undergraduate medical (MBBS), dental (BDS), AYUSH (BAMS, BUMS, BHMS) and veterinary courses across government and private institutions in India.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <button
                onClick={() => scrollTo('subject-prep-section')}
                className="px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-sm sm:text-base shadow-lg shadow-indigo-600/30 hover:shadow-indigo-600/50 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
              >
                <Zap className="w-4 h-4 fill-white" />
                <span>Start Practicing</span>
              </button>

              <button
                onClick={() => scrollTo('pyqs-section')}
                className="px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-bold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 shadow-xs"
              >
                <FileText className="w-4 h-4 text-indigo-400" />
                <span>Explore PYQs</span>
              </button>
            </div>

            {/* Quick Metrics Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3">
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Total Marks</span>
                <span className="text-sm font-black text-white">720 Marks</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Questions</span>
                <span className="text-sm font-black text-white">180 Questions</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Duration</span>
                <span className="text-sm font-black text-white">3h 20m (200 min)</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700/80">
                <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Marking</span>
                <span className="text-sm font-black text-emerald-400">+4 / -1 Mark</span>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Premium Dark Live Mock Test Card (5 Cols) */}
          <div className="lg:col-span-5">
            <div className="relative rounded-3xl p-6 sm:p-7 bg-slate-900/90 border border-indigo-500/30 backdrop-blur-xl shadow-2xl shadow-indigo-950/80 space-y-5 hover:border-indigo-400/50 transition-all group">
              
              {/* Subtle top glow line */}
              <div className="absolute top-0 left-1/4 right-1/4 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent" />

              {/* Card Header: Live indicator & Active status */}
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs font-black tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
                  <span>LIVE MOCK TEST</span>
                </div>
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                  ACTIVE
                </span>
              </div>

              {/* Card Title */}
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-white leading-snug">
                  NEET UG 2026 All India Full Mock Test #1
                </h2>
                <p className="text-xs text-slate-400 mt-1">
                  Full 720-mark official simulation strictly matching NTA question formats and timing.
                </p>
              </div>

              {/* Stats Box */}
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="p-3 rounded-2xl bg-slate-800/90 border border-slate-700/80">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">TOTAL MARKS</span>
                  <span className="text-base font-black text-white">720 Marks</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-800/90 border border-slate-700/80">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">DURATION</span>
                  <span className="text-base font-black text-white">3h 20m</span>
                  <span className="text-[10px] text-slate-400 block">(200 Minutes)</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-800/90 border border-slate-700/80">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">QUESTIONS</span>
                  <span className="text-base font-black text-white">180 Questions</span>
                </div>
                <div className="p-3 rounded-2xl bg-slate-800/90 border border-slate-700/80">
                  <span className="text-[10px] font-extrabold uppercase text-slate-400 block">NEGATIVE MARK</span>
                  <span className="text-base font-black text-rose-400">-1 Mark</span>
                </div>
              </div>

              {/* Sections List */}
              <div className="p-3 rounded-2xl bg-slate-800/50 border border-slate-700/50 text-xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                  4 SECTIONS:
                </span>
                <div className="flex items-center justify-between text-slate-200 font-bold text-[11px]">
                  <span>Physics (45Q)</span>
                  <span>•</span>
                  <span>Chemistry (45Q)</span>
                  <span>•</span>
                  <span>Botany (45Q)</span>
                  <span>•</span>
                  <span>Zoology (45Q)</span>
                </div>
              </div>

              {/* Primary Action Button */}
              <Link
                href="/mock-tests/55555555-5555-5555-5555-555555555504"
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-sm sm:text-base flex items-center justify-center space-x-2 shadow-xl shadow-amber-500/25 hover:shadow-amber-500/40 hover:-translate-y-0.5 transition-all"
              >
                <span>Attempt Full Mock Now</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>

              <div className="text-center">
                <span className="text-[11px] text-slate-400">
                  Free instant All-India rank, detailed answer solutions & weak-area analytics.
                </span>
              </div>

            </div>
          </div>

        </div>

      </div>
    </section>
  );
};

export default NEETHero;
