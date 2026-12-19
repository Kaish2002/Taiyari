'use client';

import React, { useState } from 'react';
import { 
  TrendingUp, 
  CheckCircle2, 
  Search, 
  Award, 
  Building, 
  Info,
  ShieldCheck
} from 'lucide-react';
import { NEET_QUALIFYING_CUTOFFS, NEET_COLLEGE_CLOSING_RANKS } from './neetData';

export const NEETCutoffTrends: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'qualifying' | 'colleges'>('qualifying');
  const [selectedYear, setSelectedYear] = useState<string>('2024');

  const filteredQualifying = NEET_QUALIFYING_CUTOFFS.filter((q) => q.year === selectedYear);

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
              <TrendingUp className="w-3.5 h-3.5 text-teal-600" />
              Official NTA & MCC Score Benchmarks
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            NEET UG Cutoff & Admission Trends
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Qualifying percentiles declared by NTA and opening/closing ranks for top Government Medical Colleges (GMCs).
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex max-w-full items-center bg-slate-100 p-1 rounded-xl border border-slate-200 overflow-x-auto scrollbar-none shrink-0">
          <button
            onClick={() => setActiveTab('qualifying')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'qualifying' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            QUALIFYING PERCENTILES
          </button>
          <button
            onClick={() => setActiveTab('colleges')}
            className={`px-3.5 py-2 rounded-lg text-xs font-extrabold transition-all ${
              activeTab === 'colleges' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            TOP MEDICAL COLLEGES
          </button>
        </div>
      </div>

      {activeTab === 'qualifying' ? (
        <div className="space-y-4">
          
          {/* Year Filter */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-slate-500">NEET Result Year:</span>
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
            <span className="text-[11px] text-slate-500 font-semibold hidden sm:inline">
              Declared by National Testing Agency
            </span>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[720px] text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5">Qualifying Percentile</th>
                  <th className="p-3.5">Cutoff Marks Range (Out of 720)</th>
                  <th className="p-3.5 text-right">Candidates Qualified</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredQualifying.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">
                      {row.category}
                    </td>
                    <td className="p-3.5 font-semibold text-teal-700">
                      {row.qualifyingPercentile}
                    </td>
                    <td className="p-3.5">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-teal-50 text-teal-900 border border-teal-200 font-black text-sm">
                        {row.marksRange}
                      </span>
                    </td>
                    <td className="p-3.5 text-right text-slate-600 font-semibold">
                      {row.candidatesQualified}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200 text-xs text-teal-900">
            <strong>Note on Eligibility vs Admission:</strong> Scoring within the qualifying cutoff percentile makes a candidate eligible to participate in MCC / State Quota Counselling. Admission to Government Medical Colleges depends on All India Rank (AIR) and college merit lists.
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full min-w-[720px] text-left text-xs border-collapse">
              <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
                <tr>
                  <th className="p-3.5">Medical College & Location</th>
                  <th className="p-3.5">Category & Quota</th>
                  <th className="p-3.5">Opening Rank</th>
                  <th className="p-3.5">Closing Rank</th>
                  <th className="p-3.5 text-right">Approx. Score Required</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {NEET_COLLEGE_CLOSING_RANKS.map((col, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                    <td className="p-3.5 font-bold text-slate-900">
                      <div>{col.collegeName}</div>
                      <span className="text-[11px] text-slate-500 font-normal">{col.location}</span>
                    </td>
                    <td className="p-3.5 text-slate-700">
                      <span className="font-semibold">{col.category}</span> ({col.quota})
                    </td>
                    <td className="p-3.5 font-semibold text-slate-800">
                      AIR {col.openingRank}
                    </td>
                    <td className="p-3.5 font-black text-teal-700">
                      AIR {col.closingRank}
                    </td>
                    <td className="p-3.5 text-right">
                      <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-xs">
                        {col.neetScoreRequired}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </section>
  );
};

export default NEETCutoffTrends;
