'use client';

import React from 'react';
import Link from 'next/link';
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
import { Exam } from '@/lib/types';
import { SSC_PRESENTATION_DATA } from './sscData';

const DEFAULT_SSC_EXAMS: Partial<Exam>[] = [
  { id: '22222222-2222-2222-2222-222222222201', name: 'SSC CGL', slug: 'ssc-cgl', short_code: 'SSC CGL', status: 'active', display_order: 1, conducting_body: 'SSC' },
  { id: '22222222-2222-2222-2222-222222222202', name: 'SSC CHSL', slug: 'ssc-chsl', short_code: 'SSC CHSL', status: 'active', display_order: 2, conducting_body: 'SSC' },
  { id: '1b9a5736-c3bf-4627-8e5d-41ba0b98f180', name: 'SSC MTS (Multi-Tasking Staff)', slug: 'ssc-mts', short_code: 'SSC MTS', status: 'coming_soon', display_order: 3, conducting_body: 'SSC' },
  { id: 'bc145088-1587-44cc-898d-0ebc929aa125', name: 'SSC GD Constable', slug: 'ssc-gd', short_code: 'SSC GD', status: 'coming_soon', display_order: 4, conducting_body: 'SSC' },
  { id: 'fe99dc41-0866-465b-b2c1-2af9658d7cc5', name: 'SSC CPO (Central Police Organisation)', slug: 'ssc-cpo', short_code: 'SSC CPO', status: 'coming_soon', display_order: 5, conducting_body: 'SSC' },
  { id: '6063aba6-c412-4806-b693-a8879484fca3', name: 'SSC JE (Junior Engineer)', slug: 'ssc-je', short_code: 'SSC JE', status: 'coming_soon', display_order: 6, conducting_body: 'SSC' },
  { id: '93421124-b10e-4470-b270-93d0be9d6d4a', name: 'SSC Stenographer (Grade C & D)', slug: 'ssc-stenographer', short_code: 'SSC Steno', status: 'coming_soon', display_order: 7, conducting_body: 'SSC' },
  { id: '3fc69fe6-0314-4cd2-afdf-60138a84487d', name: 'SSC JHT (Junior Hindi Translator)', slug: 'ssc-jht', short_code: 'SSC JHT', status: 'coming_soon', display_order: 8, conducting_body: 'SSC' },
  { id: '0c86c8e9-f2ad-4262-b347-ea7f432b84e3', name: 'SSC Selection Post', slug: 'ssc-selection-post', short_code: 'SSC Phase', status: 'coming_soon', display_order: 9, conducting_body: 'SSC' },
];

const SLUG_TO_SECTION_ID: Record<string, string> = {
  'ssc-cgl': 'cgl',
  'ssc-chsl': 'chsl',
  'ssc-mts': 'mts',
  'ssc-gd': 'gd',
  'ssc-cpo': 'cpo',
  'ssc-je': 'je',
  'ssc-stenographer': 'steno',
  'ssc-jht': 'jht',
  'ssc-selection-post': 'selection_posts',
};

interface SSCExamCardsProps {
  exams?: Exam[];
  onSelectExam: (examId: string) => void;
}

export const SSCExamCards: React.FC<SSCExamCardsProps> = ({ exams = [], onSelectExam }) => {
  const displayExams = exams.length > 0 ? exams : (DEFAULT_SSC_EXAMS as Exam[]);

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
          <span className="text-lg font-black text-indigo-900">{displayExams.length} Specialized Hubs</span>
        </div>
      </div>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {displayExams.map((exam) => {
          const meta = SSC_PRESENTATION_DATA[exam.slug] || {};
          const code = meta.code || exam.short_code || exam.slug.replace('ssc-', '').toUpperCase();
          const fullName = meta.fullName || exam.description || exam.name;
          const qualification = meta.qualification || exam.eligibility || 'Refer to official notification';
          const ageLimit = meta.ageLimit || 'As per notification rules';
          const payLevel = meta.payLevel || 'Central 7th CPC Pay Scale';
          const tentativeVacancies = meta.tentativeVacancies || 'Announced per cycle';
          const stages = meta.stages || (exam.selection_process ? [exam.selection_process] : ['Tier-I CBT', 'Document Verification']);
          const examSummary = meta.examSummary || exam.description;
          const statusBadge = meta.status2026 || (exam.status === 'active' ? 'Active Exam Portal' : 'Preparation Hub Coming Soon');
          const quickViewId = SLUG_TO_SECTION_ID[exam.slug] || exam.slug;

          return (
            <div
              key={exam.id || exam.slug}
              className="p-5 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-3.5">
                {/* Badge & Code */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-slate-900 text-white tracking-wider">
                    {code}
                  </span>
                  <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 truncate max-w-[180px]">
                    {statusBadge}
                  </span>
                </div>

                <div>
                  <h3 className="text-lg font-black text-slate-900 leading-snug group-hover:text-indigo-600 transition-colors">
                    {exam.name}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 mt-0.5">
                    {fullName}
                  </p>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                  {examSummary}
                </p>

                {/* Specs Grid */}
                <div className="space-y-1.5 pt-2 border-t border-slate-200/80 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold text-[11px]">Qualification:</span>
                    <span className="text-slate-800 font-semibold text-right truncate max-w-[170px]">
                      {qualification}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold text-[11px]">Age Limit:</span>
                    <span className="text-slate-800 font-semibold">{ageLimit}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold text-[11px]">Pay Scale:</span>
                    <span className="text-indigo-700 font-bold">{payLevel}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-bold text-[11px]">Vacancies:</span>
                    <span className="text-amber-700 font-bold">{tentativeVacancies}</span>
                  </div>
                </div>

                {/* Stages List */}
                <div className="pt-2 border-t border-slate-200/80">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Selection Stages:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {stages.map((stage, idx) => (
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

              {/* CTA Buttons */}
              <div className="pt-2 space-y-1.5">
                <Link
                  href={`/exams/${exam.slug}`}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 group-hover:bg-indigo-600 text-white font-bold text-xs flex items-center justify-between transition-colors shadow-xs"
                >
                  <span>{exam.name} Dedicated Portal</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <button
                  type="button"
                  onClick={() => onSelectExam(quickViewId)}
                  className="w-full text-center text-[11px] font-semibold text-slate-400 hover:text-slate-700 py-1 transition-colors"
                >
                  Quick View on this Page
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default SSCExamCards;
