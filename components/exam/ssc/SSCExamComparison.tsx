'use client';

import React from 'react';
import { 
  Scale, 
  CheckCircle2, 
  HelpCircle, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Exam } from '@/lib/types';
import { SSC_PRESENTATION_DATA } from './sscData';

const DEFAULT_SSC_EXAMS: Partial<Exam>[] = [
  { id: '22222222-2222-2222-2222-222222222201', name: 'SSC CGL', slug: 'ssc-cgl', short_code: 'SSC CGL', status: 'active', display_order: 1 },
  { id: '22222222-2222-2222-2222-222222222202', name: 'SSC CHSL', slug: 'ssc-chsl', short_code: 'SSC CHSL', status: 'active', display_order: 2 },
  { id: '1b9a5736-c3bf-4627-8e5d-41ba0b98f180', name: 'SSC MTS (Multi-Tasking Staff)', slug: 'ssc-mts', short_code: 'SSC MTS', status: 'coming_soon', display_order: 3 },
  { id: 'bc145088-1587-44cc-898d-0ebc929aa125', name: 'SSC GD Constable', slug: 'ssc-gd', short_code: 'SSC GD', status: 'coming_soon', display_order: 4 },
  { id: 'fe99dc41-0866-465b-b2c1-2af9658d7cc5', name: 'SSC CPO (Central Police Organisation)', slug: 'ssc-cpo', short_code: 'SSC CPO', status: 'coming_soon', display_order: 5 },
  { id: '6063aba6-c412-4806-b693-a8879484fca3', name: 'SSC JE (Junior Engineer)', slug: 'ssc-je', short_code: 'SSC JE', status: 'coming_soon', display_order: 6 },
  { id: '93421124-b10e-4470-b270-93d0be9d6d4a', name: 'SSC Stenographer (Grade C & D)', slug: 'ssc-stenographer', short_code: 'SSC Steno', status: 'coming_soon', display_order: 7 },
  { id: '3fc69fe6-0314-4cd2-afdf-60138a84487d', name: 'SSC JHT (Junior Hindi Translator)', slug: 'ssc-jht', short_code: 'SSC JHT', status: 'coming_soon', display_order: 8 },
  { id: '0c86c8e9-f2ad-4262-b347-ea7f432b84e3', name: 'SSC Selection Post', slug: 'ssc-selection-post', short_code: 'SSC Phase', status: 'coming_soon', display_order: 9 },
];

interface SSCExamComparisonProps {
  exams?: Exam[];
}

export const SSCExamComparison: React.FC<SSCExamComparisonProps> = ({ exams = [] }) => {
  const displayExams = exams.length > 0 ? exams : (DEFAULT_SSC_EXAMS as Exam[]);

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Scale className="w-3.5 h-3.5 text-indigo-600" />
              Career Navigation Matrix
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Which SSC Exam Should You Prepare For?
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Compare educational eligibility, age boundaries, selection stages, pay levels, and skill prerequisites.
          </p>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full min-w-[760px] text-left text-xs border-collapse">
          <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
            <tr>
              <th className="p-3.5">Examination</th>
              <th className="p-3.5">Min. Qualification</th>
              <th className="p-3.5">Age Range</th>
              <th className="p-3.5">Stages</th>
              <th className="p-3.5">Pay Scale</th>
              <th className="p-3.5">Physical / Skill Prerequisite</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {displayExams.map((exam) => {
              const meta = SSC_PRESENTATION_DATA[exam.slug] || {};
              const code = meta.code || exam.short_code || exam.slug.replace('ssc-', '').toUpperCase();
              const qualification = meta.qualification || exam.eligibility || 'Refer to notification';
              const ageLimit = meta.ageLimit || 'As per rules';
              const stages = meta.stages || (exam.selection_process ? [exam.selection_process] : ['Tier-I CBT']);
              const payLevel = meta.payLevel || 'Central 7th CPC Pay Scale';
              const physical = meta.physicalSkillTest || 'Standard DV / No physical test';

              return (
                <tr key={exam.id || exam.slug} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3.5 font-bold text-slate-900">
                    <div className="text-sm font-black text-indigo-900">{exam.name}</div>
                    <span className="text-[10.5px] font-semibold text-slate-500">{code}</span>
                  </td>
                  <td className="p-3.5 font-semibold text-slate-800">
                    {qualification}
                  </td>
                  <td className="p-3.5 text-slate-700">
                    {ageLimit}
                  </td>
                  <td className="p-3.5 text-slate-600">
                    {stages.length} Stages ({stages[0]?.split('(')[0]?.trim()})
                  </td>
                  <td className="p-3.5 font-bold text-indigo-700">
                    {payLevel.split('(')[0]?.trim()}
                  </td>
                  <td className="p-3.5 text-slate-600 text-[11px]">
                    {physical}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

    </section>
  );
};

export default SSCExamComparison;
