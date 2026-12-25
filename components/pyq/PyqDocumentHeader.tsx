'use client';

import React from 'react';
import { Calendar, Clock, Award, ShieldCheck, Layers } from 'lucide-react';

interface PyqDocumentHeaderProps {
  examName: string;
  tier?: string;
  year: number;
  date?: string;
  shift?: string;
  totalQuestions: number;
  totalMarks: number | null;
  durationMinutes: number | null;
}

export const PyqDocumentHeader: React.FC<PyqDocumentHeaderProps> = ({
  examName,
  tier,
  year,
  date,
  shift,
  totalQuestions,
  totalMarks,
  durationMinutes,
}) => {
  return (
    <header className="bg-white border-b-2 border-brand-600 pb-6 mb-8 rounded-2xl shadow-xs p-6 print:p-0 print:border-b print:shadow-none">
      
      {/* Brand & Document Type Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 print:pb-3">
        <div className="flex items-center space-x-3.5">
          <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center p-1 shrink-0 print:w-10 print:h-10">
            <img
              src="/logo.png"
              alt="Taiyari Logo"
              className="w-10 h-10 object-cover rounded-xl print:w-8 print:h-8"
            />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-2xl font-black text-slate-900 tracking-tight">
                Taiyari<span className="text-brand-600">Book</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-brand-600 text-white text-[10px] font-black uppercase tracking-wider print:bg-slate-900">
                Solved Paper
              </span>
            </div>
            <p className="text-xs text-slate-500 font-semibold tracking-wide print:text-[10px]">
              India&apos;s Premier Competitive Exam Preparation Platform • TAIYARIBOOK.COM
            </p>
          </div>
        </div>

        <div className="text-right flex flex-col items-end shrink-0 print:text-left print:items-start">
          <span className="inline-flex items-center space-x-1 text-xs font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg print:border-none print:bg-transparent print:p-0">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>100% Verified Answer Key & Solutions</span>
          </span>
          <span className="text-[11px] text-slate-400 font-medium mt-1">
            Official Exam Pattern & Question Memory Archive
          </span>
        </div>
      </div>

      {/* Main Exam Title Block */}
      <div className="pt-5 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-lg bg-slate-900 text-white font-extrabold text-xs uppercase tracking-wider">
            {examName}
          </span>
          {tier && (
            <span className="px-3 py-1 rounded-lg bg-brand-50 border border-brand-200 text-brand-700 font-bold text-xs">
              {tier}
            </span>
          )}
          <span className="px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold text-xs">
            {year} Session
          </span>
          {shift && (
            <span className="px-3 py-1 rounded-lg bg-purple-50 border border-purple-200 text-purple-700 font-bold text-xs">
              {shift}
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-snug print:text-xl">
          {examName} {year} {tier ? `(${tier}) ` : ''}Solved Question Paper
        </h1>

        {/* Exam Metadata Info Pills */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs font-semibold text-slate-600 print:text-[11px]">
          {date && (
            <div className="flex items-center space-x-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 print:p-1 print:border-none">
              <Calendar className="w-4 h-4 text-brand-600 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Exam Date</div>
                <div className="font-bold text-slate-900">{date}</div>
              </div>
            </div>
          )}

          <div className="flex items-center space-x-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 print:p-1 print:border-none">
            <Layers className="w-4 h-4 text-brand-600 shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase font-bold">Total Questions</div>
              <div className="font-bold text-slate-900">{totalQuestions} MCQs</div>
            </div>
          </div>

          {totalMarks !== null && (
            <div className="flex items-center space-x-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 print:p-1 print:border-none">
              <Award className="w-4 h-4 text-brand-600 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Total Marks</div>
                <div className="font-bold text-slate-900">{totalMarks} Marks</div>
              </div>
            </div>
          )}

          {durationMinutes !== null && (
            <div className="flex items-center space-x-2 bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 print:p-1 print:border-none">
              <Clock className="w-4 h-4 text-brand-600 shrink-0" />
              <div>
                <div className="text-[10px] text-slate-400 uppercase font-bold">Time Allowed</div>
                <div className="font-bold text-slate-900">{durationMinutes} Minutes</div>
              </div>
            </div>
          )}
        </div>
      </div>

    </header>
  );
};
