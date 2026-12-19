'use client';

import React from 'react';
import { 
  ShieldCheck, 
  Award, 
  Clock, 
  CheckCircle2, 
  FileText, 
  MapPin,
  HeartPulse
} from 'lucide-react';
import { SSC_PRESENTATION_DATA } from './sscData';

export const SSCGDSection: React.FC = () => {
  const gdConfig = SSC_PRESENTATION_DATA['ssc-gd']!;

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              Central Armed Police Forces Cadre
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            SSC GD Constable 2026 Examination Hub
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Recruitment for Constable (General Duty) across BSF, CISF, CRPF, SSB, ITBP, Assam Rifles, SSF, and Narcotics Control Bureau.
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 text-right shrink-0">
          <span className="text-[11px] font-bold uppercase text-amber-800 block">Vacancies</span>
          <span className="text-lg font-black text-amber-900">{gdConfig.tentativeVacancies}</span>
        </div>
      </div>

      {/* Grid: CBE 80 Qs Scheme + Physical Standards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: 80 Qs CBE Pattern (6 Cols) */}
        <div className="lg:col-span-6 p-3.5 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 bg-white border border-slate-200 px-3 py-1 rounded-lg">
              CBE Written Examination
            </span>
            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
              80 Qs / 160 Marks
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900">Computer Based Test (60 Minutes)</h3>
            <p className="text-xs text-slate-500">2 Marks per question • Negative marking applies per official notice</p>
          </div>

          <div className="space-y-2 text-xs">
            {gdConfig.tier1Pattern?.sections.map((sec, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-800">{sec.name}</span>
                <span className="font-bold text-indigo-700">{sec.qCount} Qs / {sec.marks} M</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-600">
            • <strong>Choice of Language:</strong> Candidates can attempt the language section in English or Hindi.
          </div>
        </div>

        {/* Right: Physical Efficiency & Standards (6 Cols) */}
        <div className="lg:col-span-6 p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-amber-50/50 to-white border border-amber-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-amber-900 bg-amber-100 border border-amber-200 px-3 py-1 rounded-lg">
              PET & PST Specifications
            </span>
            <span className="text-xs font-bold text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded">
              Qualifying Only
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-1">
              <span className="font-bold text-slate-900 block">Physical Efficiency Test (PET - Race)</span>
              <p className="text-slate-600 text-[11px]">
                • <strong>Male Candidates:</strong> 5 km running in 24 minutes.<br />
                • <strong>Female Candidates:</strong> 1.6 km running in 8.5 minutes.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-1">
              <span className="font-bold text-slate-900 block">Physical Standard Test (PST - Height & Chest)</span>
              <p className="text-slate-600 text-[11px]">
                • <strong>Height:</strong> 170 cm (Male) / 157 cm (Female). Standard relaxations for ST & Hill regions.<br />
                • <strong>Chest (Male only):</strong> 80 cm unexpanded with minimum 5 cm expansion.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-white border border-amber-200 space-y-1">
              <span className="font-bold text-slate-900 block">Medical Examination & Force Allocation</span>
              <p className="text-slate-600 text-[11px]">
                Detailed Medical Examination (DME) followed by final merit allocation based on written CBE marks and candidate force preferences.
              </p>
            </div>
          </div>
        </div>

      </div>
    </section>
  );
};

export default SSCGDSection;
