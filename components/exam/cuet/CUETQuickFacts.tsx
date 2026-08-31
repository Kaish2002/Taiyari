'use client';

import React from 'react';
import { 
  ShieldCheck, 
  Users, 
  MapPin, 
  BookOpen, 
  Calendar, 
  CheckCircle2, 
  Sparkles,
  Info
} from 'lucide-react';
import { CUET_OFFICIAL_STATISTICS } from './cuetData';

export const CUETQuickFacts: React.FC = () => {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      
      {/* 2026 Status Alert Banner */}
      <div className="p-4 rounded-2xl bg-indigo-50/80 border border-indigo-200/80 text-indigo-950 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 block">
              OFFICIAL 2026 CYCLE STATUS
            </span>
            <p className="text-sm font-bold text-slate-900">
              {CUET_OFFICIAL_STATISTICS.status}
            </p>
          </div>
        </div>

        <span className="text-xs font-bold text-indigo-700 bg-white border border-indigo-200 px-3 py-1.5 rounded-xl shrink-0">
          NTA Press Release Verified
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
              Verified NTA 2026 Examination Benchmarks
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET UG 2026 Official Facts & Scope
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Key examination statistics and parameters released in the official NTA Information Bulletin.
          </p>
        </div>
      </div>

      {/* Grid of 4 Key Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">REGISTERED ASPIRANTS</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <span className="text-2xl font-black text-slate-900 block">
            {CUET_OFFICIAL_STATISTICS.registeredCandidates}
          </span>
          <p className="text-xs text-slate-500 font-medium">
            Unique undergraduate candidate applications nationwide
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">EXAMINATION HUBS</span>
            <MapPin className="w-4 h-4 text-emerald-600" />
          </div>
          <span className="text-2xl font-black text-slate-900 block">
            321 Cities
          </span>
          <p className="text-xs text-slate-500 font-medium">
            Including 15 designated international examination centers
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">EXAM WINDOW</span>
            <Calendar className="w-4 h-4 text-amber-600" />
          </div>
          <span className="text-xl font-black text-slate-900 block">
            11–31 May 2026
          </span>
          <p className="text-xs text-slate-500 font-medium">
            Conducted in CBT mode (Rescheduled: 06–07 June 2026)
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">SUBJECT SCHEME</span>
            <BookOpen className="w-4 h-4 text-purple-600" />
          </div>
          <span className="text-2xl font-black text-slate-900 block">
            37 Subjects
          </span>
          <p className="text-xs text-slate-500 font-medium">
            13 Languages + 23 NCERT Domains + 1 GAT
          </p>
        </div>

      </div>
    </section>
  );
};

export default CUETQuickFacts;
