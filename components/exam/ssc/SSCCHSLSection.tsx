'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Award, 
  Clock, 
  CheckCircle2, 
  FileText, 
  ArrowRight, 
  Layers,
  GraduationCap
} from 'lucide-react';
import { SSC_PRESENTATION_DATA } from './sscData';

export const SSCCHSLSection: React.FC = () => {
  const chslConfig = SSC_PRESENTATION_DATA['ssc-chsl']!;

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
              10+2 Higher Secondary Pathway
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            SSC CHSL 2026 Examination Hub
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Combined Higher Secondary (10+2) Level Examination for LDC, Junior Secretariat Assistant (JSA), DEO, and DEO Grade A posts.
          </p>
        </div>
      </div>

      {/* Grid: Tier-I vs Tier-II */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Tier-I Screening (5 Cols) */}
        <div className="lg:col-span-5 p-3.5 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-slate-900 bg-white border border-slate-200 px-3 py-1 rounded-lg">
              Tier-I Examination
            </span>
            <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
              Screening
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-black text-slate-900">Computer Based Test</h3>
            <p className="text-xs text-slate-500">100 Questions • 200 Marks • 60 Minutes Duration</p>
          </div>

          <div className="space-y-2 text-xs">
            {chslConfig.tier1Pattern?.sections.map((sec, idx) => (
              <div key={idx} className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                <span className="font-semibold text-slate-800">{sec.name}</span>
                <span className="font-bold text-indigo-700">{sec.qCount} Qs / {sec.marks} M</span>
              </div>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-[11px] text-slate-600">
            • <strong>Marking:</strong> +2 for correct, -0.50 negative marking per wrong response.
          </div>
        </div>

        {/* Right: Tier-II Merit & Skill Tests (7 Cols) */}
        <div className="lg:col-span-7 p-3.5 sm:p-5 rounded-2xl bg-gradient-to-br from-indigo-50/50 to-white border border-indigo-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-indigo-900 bg-indigo-100 border border-indigo-200 px-3 py-1 rounded-lg">
              Tier-II Examination
            </span>
            <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
              Merit + Skill Test
            </span>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3 rounded-xl bg-white border border-indigo-200 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <span className="font-bold text-slate-900">Section-I: Math (30 Qs) + Reasoning (30 Qs)</span>
                <span className="font-black text-indigo-700">180 Marks (Merit)</span>
              </div>
              <p className="text-[11px] text-slate-500">60 Questions • 1 Hour duration • 3 marks per correct answer, -1 negative.</p>
            </div>

            <div className="p-3 rounded-xl bg-white border border-indigo-200 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <span className="font-bold text-slate-900">Section-II: English (40 Qs) + General Awareness (20 Qs)</span>
                <span className="font-black text-indigo-700">180 Marks (Merit)</span>
              </div>
              <p className="text-[11px] text-slate-500">60 Questions • 1 Hour duration • 3 marks per correct answer, -1 negative.</p>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <span className="font-bold text-amber-900">Section-III: Computer Knowledge Module (15 Qs / 45 Marks)</span>
                <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded text-[10px]">QUALIFYING</span>
              </div>
              <p className="text-[11px] text-amber-800">15 Minutes duration • Mandatory qualifying standard.</p>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
                <span className="font-bold text-amber-900">Section-IV: Skill Test / Typing Test Module</span>
                <span className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded text-[10px]">QUALIFYING</span>
              </div>
              <p className="text-[11px] text-amber-800">
                • <strong>For DEO / DEO Grade A:</strong> Skill Test @ 15,000 key depressions/hour.<br />
                • <strong>For LDC / JSA:</strong> Typing Test @ 35 wpm (English) or 30 wpm (Hindi) on computer.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-indigo-900 text-white flex items-center justify-between text-xs">
            <div>
              <span className="font-extrabold text-indigo-300 block text-[10px] uppercase">Final Merit Score Basis</span>
              <span className="font-black text-sm text-white">Section-I (180M) + Section-II (180M) = 360 Total Marks</span>
            </div>
            <span className="text-[11px] bg-indigo-800 px-2.5 py-1 rounded-lg border border-indigo-700 font-bold">
              + Qualifying Computer & Skill
            </span>
          </div>
        </div>

      </div>
    </section>
  );
};

export default SSCCHSLSection;
