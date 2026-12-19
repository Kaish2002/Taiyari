'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Users, 
  Clock, 
  CheckCircle2, 
  FileText, 
  Award, 
  ShieldCheck, 
  AlertCircle 
} from 'lucide-react';

export const SSCMTSSection: React.FC = () => {
  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Users className="w-3.5 h-3.5 text-indigo-600" />
              10th Matriculation Cadre
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            SSC MTS & Havaldar (CBIC/CBN) 2026
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Separate selection tracks: Multi-Tasking Staff (Non-Technical) vs Havaldar in Central Board of Indirect Taxes and Narcotics.
          </p>
        </div>
      </div>

      {/* 2-Column Grid: Session-I vs Session-II */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Session-I (Qualifying - No Negative) */}
        <div className="lg:col-span-6 p-3.5 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 bg-white border border-slate-200 px-3 py-1 rounded-lg">
              Session-I (45 Minutes)
            </span>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              NO NEGATIVE MARKING
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900">Numerical & Reasoning Session</h3>
            <p className="text-xs text-slate-500">40 Questions • 120 Marks • Qualifying Threshold Applies</p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-800">Numerical and Mathematical Ability</span>
              <span className="font-bold text-indigo-700">20 Qs / 60 Marks</span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-800">Reasoning Ability and Problem Solving</span>
              <span className="font-bold text-indigo-700">20 Qs / 60 Marks</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
            <strong>Key Official Rule:</strong> There is <strong>NO negative marking</strong> in Session-I. Candidate performance in Session-I is evaluated first to qualify for Session-II evaluation.
          </div>
        </div>

        {/* Right: Session-II (Merit Counted - Negative Marking) */}
        <div className="lg:col-span-6 p-3.5 sm:p-5 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-indigo-900 bg-indigo-100 border border-indigo-200 px-3 py-1 rounded-lg">
              Session-II (45 Minutes)
            </span>
            <span className="text-xs font-bold text-rose-800 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
              -1 MARK NEGATIVE
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900">Merit Determining Session</h3>
            <p className="text-xs text-slate-600">50 Questions • 150 Marks • Final Selection Basis</p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="p-3 rounded-xl bg-white border border-indigo-200 flex items-center justify-between">
              <span className="font-semibold text-slate-800">General Awareness</span>
              <span className="font-bold text-indigo-700">25 Qs / 75 Marks</span>
            </div>
            <div className="p-3 rounded-xl bg-white border border-indigo-200 flex items-center justify-between">
              <span className="font-semibold text-slate-800">English Language and Comprehension</span>
              <span className="font-bold text-indigo-700">25 Qs / 75 Marks</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-indigo-900 text-white text-[11px] space-y-1">
            <span className="font-black block text-indigo-300">Final Merit Formula:</span>
            <p>For ordinary MTS posts, selection is made <strong>strictly on the basis of normalized marks in Session-II (150 Marks)</strong>.</p>
          </div>
        </div>

      </div>

      {/* Havaldar Physical Requirements Box */}
      <div className="mt-6 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
        <div className="flex items-center gap-2 font-bold text-amber-900">
          <ShieldCheck className="w-4 h-4 text-amber-700" />
          <span>Special Track: Havaldar in CBIC & CBN Physical Standards (PET / PST)</span>
        </div>
        <p className="leading-relaxed">
          Candidates who opt and qualify for <strong>Havaldar posts</strong> must additionally undergo:
          <br />• <strong>PET Walking:</strong> 1,600 metres in 15 minutes (Male) / 1 km in 20 minutes (Female).
          <br />• <strong>PST Minimum Height:</strong> 157.5 cm (Male) / 152 cm (Female).
          <br /><em>Note: Physical standards do NOT apply to ordinary Multi-Tasking Staff (MTS) positions.</em>
        </p>
      </div>

    </section>
  );
};

export default SSCMTSSection;
