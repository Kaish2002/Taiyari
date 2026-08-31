'use client';

import React from 'react';
import { 
  Building2, 
  ArrowRight, 
  GraduationCap, 
  Calendar, 
  Award, 
  Layers, 
  Users, 
  CheckCircle2,
  Sparkles,
  ShieldCheck
} from 'lucide-react';
import { SSC_MAJOR_EXAMS, SSCExamConfig } from './sscData';

interface SSCExamCardsProps {
  onSelectExam: (examId: string) => void;
}

export const SSCExamCards: React.FC<SSCExamCardsProps> = ({ onSelectExam }) => {
  return (
    <section id="exam-cards-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Comprehensive Recruitment Directory
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Major SSC Examinations
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Explore recruitment criteria, stages, pay levels, and preparation modules across Staff Selection Commission pathways.
          </p>
        </div>

        <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-200 text-right shrink-0">
          <span className="text-[11px] font-bold uppercase text-indigo-800 block">Exam Portals</span>
          <span className="text-lg font-black text-indigo-900">9 Specialized Hubs</span>
        </div>
      </div>

      {/* Grid of 9 Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {SSC_MAJOR_EXAMS.map((exam) => (
          <div
            key={exam.id}
            className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
          >
            <div className="space-y-3.5">
              {/* Badge & Code */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-slate-900 text-white tracking-wider">
                  {exam.code}
                </span>
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 truncate max-w-[180px]">
                  {exam.status2026}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-black text-slate-900 leading-snug group-hover:text-indigo-600 transition-colors">
                  {exam.name}
                </h3>
                <p className="text-xs font-semibold text-slate-500 mt-0.5">
                  {exam.fullName}
                </p>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                {exam.examSummary}
              </p>

              {/* Specs Grid */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200/80 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-bold text-[11px]">Qualification:</span>
                  <span className="text-slate-800 font-semibold text-right truncate max-w-[170px]">
                    {exam.qualification}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-bold text-[11px]">Age Limit:</span>
                  <span className="text-slate-800 font-semibold">{exam.ageLimit}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-bold text-[11px]">Pay Scale:</span>
                  <span className="text-indigo-700 font-bold">{exam.payLevel}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 font-bold text-[11px]">Vacancies:</span>
                  <span className="text-amber-700 font-bold">{exam.tentativeVacancies}</span>
                </div>
              </div>

              {/* Stages List */}
              <div className="pt-2 border-t border-slate-200/80">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                  Selection Stages:
                </span>
                <div className="flex flex-wrap gap-1">
                  {exam.stages.map((stage, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-semibold text-slate-700"
                    >
                      {stage}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* CTA Button */}
            <div className="pt-2">
              <button
                onClick={() => onSelectExam(exam.id)}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-900 group-hover:bg-indigo-600 text-white font-bold text-xs flex items-center justify-between transition-colors shadow-xs"
              >
                <span>Explore {exam.name} Preparation Hub</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default SSCExamCards;
