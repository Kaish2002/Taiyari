'use client';

import React from 'react';
import { 
  Scale, 
  CheckCircle2, 
  HelpCircle, 
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { SSC_MAJOR_EXAMS } from './sscData';

export const SSCExamComparison: React.FC = () => {
  return (
    <section className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Scale className="w-3.5 h-3.5 text-indigo-600" />
              Career Navigation Matrix
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            Which SSC Exam Should You Prepare For?
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Compare educational eligibility, age boundaries, selection stages, pay levels, and skill prerequisites.
          </p>
        </div>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full text-left text-xs border-collapse">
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
            {SSC_MAJOR_EXAMS.map((exam) => (
              <tr key={exam.id} className="hover:bg-slate-50/80 transition-colors">
                <td className="p-3.5 font-bold text-slate-900">
                  <div className="text-sm font-black text-indigo-900">{exam.name}</div>
                  <span className="text-[10.5px] font-semibold text-slate-500">{exam.code}</span>
                </td>
                <td className="p-3.5 font-semibold text-slate-800">
                  {exam.qualification}
                </td>
                <td className="p-3.5 text-slate-700">
                  {exam.ageLimit}
                </td>
                <td className="p-3.5 text-slate-600">
                  {exam.stages.length} Stages ({exam.stages[0]?.split('(')[0]?.trim()})
                </td>
                <td className="p-3.5 font-bold text-indigo-700">
                  {exam.payLevel.split('(')[0]?.trim()}
                </td>
                <td className="p-3.5 text-slate-600 text-[11px]">
                  {exam.physicalSkillTest || 'Standard DV / No physical test'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </section>
  );
};

export default SSCExamComparison;
