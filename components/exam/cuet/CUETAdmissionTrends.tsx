'use client';

import React, { useState } from 'react';
import { 
  TrendingUp, 
  Search, 
  ExternalLink, 
  CheckCircle2, 
  HelpCircle, 
  Building,
  Info
} from 'lucide-react';
import { CUET_ADMISSION_TRENDS, CUETAdmissionTrend } from './cuetData';

export const CUETAdmissionTrends: React.FC = () => {
  const [selectedUni, setSelectedUni] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('2025');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const filteredTrends = CUET_ADMISSION_TRENDS.filter((t) => {
    const matchUni = selectedUni === 'all' || t.university.toLowerCase().includes(selectedUni.toLowerCase());
    const matchYear = selectedYear === 'all' || t.year === selectedYear;
    const matchSearch = t.programme.toLowerCase().includes(searchQuery.toLowerCase()) || t.university.toLowerCase().includes(searchQuery.toLowerCase());
    return matchUni && matchYear && matchSearch;
  });

  return (
    <section id="admission-trends-section" className="bg-white rounded-2xl border border-slate-200 p-6 md:p-8 shadow-sm scroll-mt-20">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
              University Merit Lists & Closing Scores
            </span>
          </div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight">
            CUET Admission & Cutoff Trends
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Explore university- and programme-specific admission trends based on CUET scores, merit lists and previous closing scores where officially available.
          </p>
        </div>

        {/* Year Filter */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-slate-500">Admission Year:</span>
          {['2025', '2024', '2023'].map((yr) => (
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

      {/* Crucial Notice Alert */}
      <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs text-indigo-950 flex items-start gap-2.5 mb-6">
        <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
        <div>
          <strong>No Universal National Cutoff:</strong> CUET UG has no single national qualifying cutoff score. Individual universities (DU, BHU, JNU, JMI, AU) publish programme-wise closing scores based on their specific subject combination aggregate out of 450, 600, or 800 marks.
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6">
        {/* University Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'All Universities' },
            { id: 'delhi', label: 'Delhi University (DU)' },
            { id: 'bhu', label: 'Banaras Hindu Univ (BHU)' },
            { id: 'jnu', label: 'JNU' },
          ].map((u) => (
            <button
              key={u.id}
              onClick={() => setSelectedUni(u.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedUni === u.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {u.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search programme (e.g. Economics)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-slate-100 text-slate-900 font-bold border-b border-slate-200">
            <tr>
              <th className="p-3.5">University / College</th>
              <th className="p-3.5">Programme</th>
              <th className="p-3.5">Category</th>
              <th className="p-3.5">Admission Closing Score</th>
              <th className="p-3.5">Score Basis</th>
              <th className="p-3.5 text-right">Official Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {filteredTrends.length > 0 ? (
              filteredTrends.map((row, idx) => (
                <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                  <td className="p-3.5 font-bold text-slate-900">
                    {row.university}
                  </td>
                  <td className="p-3.5 font-semibold text-indigo-700">
                    {row.programme}
                  </td>
                  <td className="p-3.5 text-slate-700">
                    {row.category}
                  </td>
                  <td className="p-3.5">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-900 border border-indigo-200 font-black text-sm">
                      {row.closingScore}
                    </span>
                  </td>
                  <td className="p-3.5 text-slate-500 font-medium">
                    {row.maxMarks}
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
                  Official programme-wise cutoff not published / not available for this combination.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="pt-4 mt-4 border-t border-slate-100 text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-3">
        <span>Sourced directly from participating universities&apos; First Round Seat Allocation reports.</span>
        <span className="font-semibold text-indigo-700">Subject combination weights apply per degree prospectus.</span>
      </div>
    </section>
  );
};

export default CUETAdmissionTrends;
