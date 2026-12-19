'use client';

import React from 'react';
import { 
  ShieldCheck, 
  Layers, 
  Award, 
  FileText, 
  HelpCircle,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export const UPSCQuickStructure: React.FC = () => {
  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-maroon-50 text-maroon-800 border border-maroon-200">
              <ShieldCheck className="w-3.5 h-3.5 text-maroon-600" />
              Official Examination Scheme
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            UPSC CSE Exam Structure & Marks Scheme
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Understanding the distinction between Qualifying Papers, Merit Counted Papers, and Final Ranking.
          </p>
        </div>
      </div>

      {/* Main Grid: Prelims vs Mains vs Interview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Card 1: Prelims (400 Marks) */}
        <div className="rounded-2xl bg-amber-50/40 border border-amber-200/80 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">
                Stage 1 • Preliminary
              </span>
              <span className="text-xs font-bold text-amber-900">400 Total Marks</span>
            </div>
            
            <h3 className="text-lg font-black text-slate-900">Objective Screening</h3>
            
            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Paper I: General Studies (GS 1)</span>
                  <span className="font-extrabold text-amber-700">200 Marks</span>
                </div>
                <p className="text-slate-500 text-[11px]">100 MCQs • 2 Hours • Negative: 1/3rd (0.66 marks)</p>
                <div className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 mt-1 inline-block">
                  Determines Prelims Cutoff & Merit
                </div>
              </div>

              <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Paper II: CSAT (GS 2)</span>
                  <span className="font-extrabold text-amber-700">200 Marks</span>
                </div>
                <p className="text-slate-500 text-[11px]">80 MCQs • 2 Hours • Negative: 1/3rd (0.83 marks)</p>
                <div className="text-[11px] font-semibold text-maroon-700 bg-maroon-50 px-2 py-0.5 rounded border border-maroon-200 mt-1 inline-block">
                  Qualifying Paper • 33% Minimum (66 Marks)
                </div>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-100/60 border border-amber-200/80 text-[11px] text-amber-900">
            <strong>Key Rule:</strong> CSAT is qualifying only. Marks obtained in GS Paper 1 alone decide selection for Mains written stage.
          </div>
        </div>

        {/* Card 2: Mains (9 Written Papers / 1750 Merit Marks) */}
        <div className="rounded-2xl bg-maroon-50/40 border border-maroon-200/80 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-maroon-800 bg-maroon-100 px-2.5 py-1 rounded-lg">
                Stage 2 • Main Examination
              </span>
              <span className="text-xs font-bold text-maroon-900">1750 Merit Marks</span>
            </div>
            
            <h3 className="text-lg font-black text-slate-900">Descriptive Written (9 Papers)</h3>
            
            <div className="space-y-2 text-xs text-slate-700">
              {/* Qualifying Papers */}
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">2 Qualifying Papers (A & B)</span>
                  <span className="text-slate-500 text-[11px]">300 Marks Each</span>
                </div>
                <span className="text-[10.5px] text-slate-500 block">
                  Paper A: Indian Language | Paper B: English (25% Qualifying • Not counted for ranking)
                </span>
              </div>

              {/* Merit Counted Papers */}
              <div className="p-2.5 rounded-xl bg-white border border-maroon-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-maroon-950">7 Papers Counted for Merit</span>
                  <span className="font-black text-maroon-700">7 × 250 = 1750</span>
                </div>
                <ul className="text-[11px] text-slate-600 space-y-0.5 pl-1">
                  <li>• <strong>Paper I:</strong> Essay (250 Marks)</li>
                  <li>• <strong>Papers II-V:</strong> GS I, II, III, IV (4 × 250 = 1000 Marks)</li>
                  <li>• <strong>Papers VI-VII:</strong> Optional Paper I & II (2 × 250 = 500 Marks)</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-maroon-100/60 border border-maroon-200/80 text-[11px] text-maroon-900">
            <strong>Key Rule:</strong> 1 Candidate selects 1 Optional Subject (2 Papers). Written merit total of 1750 determines interview call.
          </div>
        </div>

        {/* Card 3: Personality Test & Final Merit (2025 Marks) */}
        <div className="rounded-2xl bg-emerald-50/40 border border-emerald-200/80 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                Stage 3 • Interview & Final
              </span>
              <span className="text-xs font-bold text-emerald-900">2025 Grand Total</span>
            </div>
            
            <h3 className="text-lg font-black text-slate-900">Personality Test & Service Ranks</h3>
            
            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="p-3 rounded-xl bg-white border border-emerald-200 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">Personality Test (Interview)</span>
                  <span className="font-extrabold text-emerald-700">275 Marks</span>
                </div>
                <p className="text-slate-500 text-[11px]">In-person Board interview in New Delhi evaluating mental caliber, intellectual integrity, and leadership.</p>
              </div>

              <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-100/80 to-teal-100/60 border border-emerald-300 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-black text-emerald-950">Grand Final Merit Total</span>
                  <span className="font-black text-emerald-800 text-sm">2025 Marks</span>
                </div>
                <p className="text-[11px] text-emerald-900">
                  1750 (Mains Written) + 275 (Interview) = 2025 Marks
                </p>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-100/60 border border-emerald-200/80 text-[11px] text-emerald-900">
            <strong>Cadre Allocation:</strong> All-India ranking from 2025 determines appointment to IAS, IPS, IFS, IRS, and Group A/B Central Services.
          </div>
        </div>

      </div>
    </section>
  );
};

export default UPSCQuickStructure;
