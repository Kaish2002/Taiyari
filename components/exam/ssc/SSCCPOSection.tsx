'use client';

import React from 'react';
import { 
  ShieldCheck, 
  Award, 
  Clock, 
  CheckCircle2, 
  FileText, 
  MapPin,
  AlertCircle
} from 'lucide-react';
import { SSC_PRESENTATION_DATA } from './sscData';

export const SSCCPOSection: React.FC = () => {
  const cpoConfig = SSC_PRESENTATION_DATA['ssc-cpo']!;

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
              <ShieldCheck className="w-3.5 h-3.5 text-rose-600" />
              Police Sub-Inspector Officer Cadre
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            SSC CPO 2026 Examination Hub
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Sub-Inspector in Delhi Police and Central Armed Police Forces (BSF, CISF, CRPF, ITBP, SSB).
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-rose-50/70 border border-rose-200 text-right shrink-0">
          <span className="text-[11px] font-bold uppercase text-rose-800 block">Pay Scale</span>
          <span className="text-lg font-black text-rose-900">Level 6 (₹35,400)</span>
        </div>
      </div>

      {/* Grid: Paper-I + PET + Paper-II Roadmap */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Stage 1: Paper-I */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 bg-white border border-slate-200 px-2.5 py-0.5 rounded">
              Stage 1: Paper-I
            </span>
            <span className="text-xs font-bold text-indigo-700">200 Marks</span>
          </div>
          <h3 className="font-black text-slate-900 text-base">CBT (2 Hours)</h3>
          <p className="text-xs text-slate-600">
            50 Questions each in Reasoning, General Knowledge, Quantitative Aptitude, and English (200 Qs total, -0.25 negative).
          </p>
          <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
            Merit counted for shortlisting to PET/PST.
          </div>
        </div>

        {/* Stage 2: PET / PST */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-amber-50/50 border border-amber-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-amber-900 bg-amber-100 border border-amber-200 px-2.5 py-0.5 rounded">
              Stage 2: PET / PST
            </span>
            <span className="text-xs font-bold text-amber-800">QUALIFYING</span>
          </div>
          <h3 className="font-black text-slate-900 text-base">Physical Endurance</h3>
          <p className="text-xs text-slate-600">
            100m sprint (16s), 1.6km run (6.5 mins), Long jump (3.65m), High jump (1.2m), and Shot put (4.5m) for male aspirants.
          </p>
          <div className="text-[11px] text-amber-800 font-semibold pt-2 border-t border-amber-200">
            Qualifying in nature — no marks added to merit.
          </div>
        </div>

        {/* Stage 3: Paper-II */}
        <div className="p-3.5 sm:p-5 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-indigo-900 bg-indigo-100 border border-indigo-200 px-2.5 py-0.5 rounded">
              Stage 3: Paper-II
            </span>
            <span className="text-xs font-bold text-indigo-700">200 Marks</span>
          </div>
          <h3 className="font-black text-slate-900 text-base">English Language</h3>
          <p className="text-xs text-slate-600">
            200 Questions exclusively on English Language & Comprehension (2 Hours duration, -0.25 negative).
          </p>
          <div className="text-[11px] text-indigo-800 font-semibold pt-2 border-t border-indigo-200">
            Merit counted for final selection.
          </div>
        </div>

      </div>

      {/* Final Merit Box */}
      <div className="mt-6 p-4 rounded-2xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div>
          <span className="font-extrabold text-indigo-300 block text-[10px] uppercase">Final Allocation Formula</span>
          <span className="font-black text-sm text-white">Paper-I (200 Marks) + Paper-II (200 Marks) = 400 Total Marks</span>
        </div>
        <span className="text-[11px] text-slate-300">
          + Bonus marks for NCC &apos;A&apos;, &apos;B&apos;, or &apos;C&apos; Certificate holders (up to 10 marks).
        </span>
      </div>

    </section>
  );
};

export default SSCCPOSection;
