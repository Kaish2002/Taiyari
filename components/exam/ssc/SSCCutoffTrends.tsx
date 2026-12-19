'use client';

import React, { useState } from 'react';
import { 
  TrendingUp, 
  Search, 
  CheckCircle2, 
  Filter, 
  Info,
  ShieldCheck
} from 'lucide-react';
import { SSC_CUTOFF_ARCHIVE, SSCCutoff } from './sscData';

export const SSCCutoffTrends: React.FC = () => {
  const [selectedExam, setSelectedExam] = useState<string>('SSC CGL');
  const [selectedYear, setSelectedYear] = useState<string>('2024');

  const filteredCutoffs = SSC_CUTOFF_ARCHIVE.filter((c) => {
    const matchExam = selectedExam === 'all' || c.exam.toLowerCase() === selectedExam.toLowerCase();
    const matchYear = selectedYear === 'all' || c.year === selectedYear;
    return matchExam && matchYear;
  });

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
              Official SSC Result Benchmarks
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            SSC Exam Cutoff Trends
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Exam-specific and post/list-specific qualifying cutoff marks verified directly from official SSC result write-ups.
          </p>
        </div>

        {/* Year Filter */}
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-xs font-bold text-slate-500">Year:</span>
          {['2024', '2023'].map((yr) => (
            <button
              key={yr}
              onClick={() => setSelectedYear(yr)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                selectedYear === yr
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>
      </div>

      {/* Info Notice */}
      <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-start gap-2.5 mb-6">
        <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <strong>No Single Universal SSC Cutoff:</strong> SSC determines distinct category-wise cutoffs for each examination, stage, and post list (e.g. CGL Tier-I has separate qualifying lists for JSO, Statistical Investigator, and All Other Posts).
        </div>
      </div>

      {/* Exam Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-6 scrollbar-none">
        {[
          { id: 'SSC CGL', label: 'CGL Cutoffs' },
          { id: 'SSC CHSL', label: 'CHSL Cutoffs' },
          { id: 'SSC MTS', label: 'MTS Cutoffs' },
          { id: 'SSC CPO', label: 'CPO Cutoffs' },
          { id: 'SSC GD', label: 'GD Constable Cutoffs' },
          { id: 'SSC JE', label: 'JE Cutoffs' },
        ].map((ex) => (
          <button
            key={ex.id}
            onClick={() => setSelectedExam(ex.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedExam === ex.id
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full min-w-[760px] text-left text-xs border-collapse">
          <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
            <tr>
              <th className="p-3.5">Exam & Stage</th>
              <th className="p-3.5">Post List / Cadre</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Official Cutoff Marks</th>
              <th className="p-3.5">Candidates Available</th>
              <th className="p-3.5 text-right">Official Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredCutoffs.length > 0 ? (
              filteredCutoffs.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3.5 font-bold text-slate-900">
                    <div>{row.exam}</div>
                    <span className="text-[10.5px] font-semibold text-slate-500">{row.stage} ({row.year})</span>
                  </td>
                  <td className="p-3.5 font-semibold text-indigo-700">
                    {row.postList}
                  </td>
                  <td className="p-3.5 text-slate-700">
                    {row.category}
                  </td>
                  <td className="p-3.5">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-200 font-black text-sm">
                      {row.cutoff}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-600 font-medium">
                    {row.candidatesAvailable}
                  </td>
                  <td className="p-3.5 text-right text-slate-500">
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {row.source}
                    </span>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500 italic">
                  Official data not available for this combination.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

    </section>
  );
};

export default SSCCutoffTrends;
