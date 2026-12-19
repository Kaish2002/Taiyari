'use client';

import React, { useState } from 'react';
import { 
  Briefcase, 
  Search, 
  ExternalLink, 
  CheckCircle2, 
  Building2, 
  Info,
  ShieldCheck,
  TrendingUp
} from 'lucide-react';
import { SSC_POPULAR_POSTS } from './sscData';

export const SSCPostsAndVacancies: React.FC = () => {
  const [selectedExam, setSelectedExam] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAll, setShowAll] = useState(false);

  const filteredPosts = SSC_POPULAR_POSTS.filter((p) => {
    const matchExam = selectedExam === 'all' || p.exam.toLowerCase().includes(selectedExam.toLowerCase());
    const matchSearch = p.postName.toLowerCase().includes(searchQuery.toLowerCase()) || p.department.toLowerCase().includes(searchQuery.toLowerCase());
    return matchExam && matchSearch;
  });
  const INITIAL = 6;
  const visiblePosts = showAll ? filteredPosts : filteredPosts.slice(0, INITIAL);

  return (
    <section data-exam-card className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 md:p-8 shadow-sm">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-50 text-indigo-800 border border-indigo-200">
              <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
              Central Government Cadres & Roles
            </span>
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Explore SSC Posts & Pay Levels
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Official department allocations, group classifications, age criteria, and pay structures under 7th Central Pay Commission.
          </p>
        </div>
      </div>

      {/* Tentative Vacancies Alert */}
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5 mb-6">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <div>
          <strong>Official Vacancy Notice:</strong> Vacancies are tentative and may be revised by the Staff Selection Commission at various stages of the recruitment process based on indents received from participating Ministries/Departments.
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 scrollbar-none">
          {[
            { id: 'all', label: 'All Cadres' },
            { id: 'cgl', label: 'CGL Posts' },
            { id: 'chsl', label: 'CHSL Posts' },
            { id: 'cpo', label: 'CPO SI Posts' },
            { id: 'mts', label: 'MTS & Havaldar' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedExam(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                selectedExam === cat.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search post or department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
          />
        </div>
      </div>

      {/* Grid of Post Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visiblePosts.map((post, idx) => (
          <div
            key={idx}
            className={`p-4 rounded-2xl border ${post.color} flex flex-col justify-between space-y-3 shadow-2xs hover:shadow-xs transition-all`}
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                  {post.exam}
                </span>
                <span className="text-[10px] font-bold text-indigo-800 bg-indigo-100/80 px-2 py-0.5 rounded">
                  {post.classification}
                </span>
              </div>

              <h4 className="font-black text-slate-900 text-sm leading-snug">
                {post.postName}
              </h4>

              <p className="text-xs text-slate-600 font-medium line-clamp-1">
                {post.department}
              </p>
            </div>

            <div className="pt-2 border-t border-slate-200/70 text-xs space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-semibold">Pay Scale:</span>
                <span className="font-bold text-slate-900">{post.payLevel}</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 font-semibold">Age Limit:</span>
                <span className="font-semibold text-slate-800">{post.ageLimit}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {filteredPosts.length === 0 && (
        <p className="py-8 text-center text-sm text-slate-500">No posts match your search.</p>
      )}

      {filteredPosts.length > INITIAL && (
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="rounded-xl bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-slate-200 transition hover:bg-slate-100"
          >
            {showAll ? 'Show fewer posts' : `Show all ${filteredPosts.length} posts`}
          </button>
        </div>
      )}

    </section>
  );
};

export default SSCPostsAndVacancies;
