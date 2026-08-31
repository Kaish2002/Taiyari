'use client';

import React from 'react';
import { 
  CheckCircle2, 
  HelpCircle, 
  Layers, 
  Clock, 
  Award, 
  FileText,
  AlertCircle,
  Cpu
} from 'lucide-react';
import { CUET_OFFICIAL_STATISTICS } from './cuetData';

export const CUETExamPattern: React.FC = () => {
  return (
    <section id="exam-pattern-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Cpu className="w-3.5 h-3.5 text-indigo-600" />
              NTA Official Testing Scheme
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET UG 2026 Exam Pattern & Marking Scheme
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Understanding test paper timings, compulsory question structures, negative marking, and subject limits.
          </p>
        </div>
      </div>

      {/* Main Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Card 1: Question Format & Timing */}
        <div className="p-5 rounded-2xl bg-indigo-50/40 border border-indigo-200 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800 bg-indigo-100 px-2.5 py-1 rounded-lg">
                Per Test Paper
              </span>
              <span className="text-xs font-bold text-indigo-900">60 Minutes</span>
            </div>

            <h3 className="text-lg font-black text-slate-900">50 Questions / Paper</h3>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 block">Question Nature</span>
                <p className="text-slate-500 text-[11px]">Multiple Choice Questions (Objective MCQs). All 50 questions are compulsory.</p>
              </div>
              <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                <span className="font-bold text-slate-900 block">Test Duration</span>
                <p className="text-slate-500 text-[11px]">60 Minutes allocated per test paper in computerized CBT mode.</p>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-indigo-100/60 border border-indigo-200 text-[11px] text-indigo-900">
            <strong>Subject Limit:</strong> Candidates can choose up to a maximum of <strong>5 subjects</strong> in total.
          </div>
        </div>

        {/* Card 2: Marking Scheme */}
        <div className="p-5 rounded-2xl bg-amber-50/40 border border-amber-200 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 bg-amber-100 px-2.5 py-1 rounded-lg">
                Score Calculation
              </span>
              <span className="text-xs font-bold text-amber-900">250 Max Marks</span>
            </div>

            <h3 className="text-lg font-black text-slate-900">+5 / -1 Marking Rule</h3>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-800">Correct Answer</span>
                <span className="font-black text-emerald-600">+5 Marks</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-800">Incorrect Answer</span>
                <span className="font-black text-rose-600">-1 Mark (Penalty)</span>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex items-center justify-between">
                <span className="font-bold text-slate-800">Unanswered Question</span>
                <span className="font-black text-slate-500">0 Marks</span>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-100/60 border border-amber-200 text-[11px] text-amber-900">
            <strong>Formula:</strong> Total Score = (Correct × 5) - (Incorrect × 1).
          </div>
        </div>

        {/* Card 3: 3-Tier Subject Categorization */}
        <div className="p-5 rounded-2xl bg-emerald-50/40 border border-emerald-200 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg">
                37 Total Subjects
              </span>
              <span className="text-xs font-bold text-emerald-900">3 Sections</span>
            </div>

            <h3 className="text-lg font-black text-slate-900">Sectional Structure</h3>

            <div className="space-y-2 text-xs text-slate-700">
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="font-bold text-slate-900 block">Section IA & IB: 13 Languages</span>
                <p className="text-slate-500 text-[11px]">English, Hindi, and 11 Regional Indian Languages.</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="font-bold text-slate-900 block">Section II: 23 Domain Subjects</span>
                <p className="text-slate-500 text-[11px]">Class 12 NCERT-mapped specialized subjects.</p>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                <span className="font-bold text-slate-900 block">Section III: 1 General Test (GAT)</span>
                <p className="text-slate-500 text-[11px]">GK, Current Affairs, Math up to Class 8 & Reasoning.</p>
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-100/60 border border-emerald-200 text-[11px] text-emerald-900">
            <strong>Subject Mapping:</strong> Choose subjects matching your target university degree requirement.
          </div>
        </div>

      </div>
    </section>
  );
};

export default CUETExamPattern;
