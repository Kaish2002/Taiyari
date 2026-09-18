'use client';

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  Award,
  Building2,
  ExternalLink,
  Filter,
  Search,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Calendar,
  Layers,
  ArrowUpDown,
  RotateCcw
} from 'lucide-react';
import { ExamQualifyingCutoff, ExamAdmissionCutoff } from '@/lib/types';

interface ExamCutoffSectionProps {
  examSlug: string;
  examName: string;
  qualifyingCutoffs: ExamQualifyingCutoff[];
  admissionCutoffs: ExamAdmissionCutoff[];
  loading?: boolean;
}

export const ExamCutoffSection: React.FC<ExamCutoffSectionProps> = ({
  examSlug,
  examName,
  qualifyingCutoffs,
  admissionCutoffs,
  loading = false,
}) => {
  const isNeet = examSlug === 'neet' || examName.toLowerCase().includes('neet');

  // Active Tab: 'qualifying' | 'admission'
  const [activeTab, setActiveTab] = useState<'qualifying' | 'admission'>('qualifying');

  // Qualifying Cutoff Filters
  const [qualifyingYear, setQualifyingYear] = useState<string>('2024');
  const [qualifyingCategory, setQualifyingCategory] = useState<string>('all');

  // Admission Cutoff Filters
  const [admissionYear, setAdmissionYear] = useState<string>('2024');
  const [admissionAuthority, setAdmissionAuthority] = useState<string>('all');
  const [admissionQuota, setAdmissionQuota] = useState<string>('all');
  const [admissionCategory, setAdmissionCategory] = useState<string>('all');
  const [admissionCourse, setAdmissionCourse] = useState<string>('all');
  const [collegeSearch, setCollegeSearch] = useState<string>('');
  const [viewMode, setViewMode] = useState<'ranks' | 'scores'>('ranks');

  // Available Years for Qualifying
  const availableQualifyingYears = useMemo(() => {
    const years = Array.from(new Set(qualifyingCutoffs.map((q) => String(q.year))));
    return years.length > 0 ? years.sort((a, b) => Number(b) - Number(a)) : ['2024', '2023', '2022'];
  }, [qualifyingCutoffs]);

  // Available Years for Admission
  const availableAdmissionYears = useMemo(() => {
    const years = Array.from(new Set(admissionCutoffs.map((a) => String(a.year))));
    return years.length > 0 ? years.sort((a, b) => Number(b) - Number(a)) : ['2024', '2023'];
  }, [admissionCutoffs]);

  // Available Courses for Admission
  const availableCourses = useMemo(() => {
    const courses = Array.from(new Set(admissionCutoffs.map((a) => a.course).filter(Boolean)));
    return courses.length > 0 ? courses : (isNeet ? ['MBBS', 'BDS', 'BAMS'] : []);
  }, [admissionCutoffs, isNeet]);

  // Available Authorities
  const availableAuthorities = useMemo(() => {
    const auths = Array.from(new Set(admissionCutoffs.map((a) => a.counselling_authority).filter(Boolean)));
    return auths.length > 0 ? auths : (isNeet ? ['MCC AIQ', 'AACCC AIQ'] : []);
  }, [admissionCutoffs, isNeet]);

  // Filtered Qualifying Cutoffs
  const filteredQualifyingData = useMemo(() => {
    return qualifyingCutoffs.filter((item) => {
      const matchYear = String(item.year) === qualifyingYear;
      const matchCat = qualifyingCategory === 'all' || item.category.toLowerCase().includes(qualifyingCategory.toLowerCase());
      return matchYear && matchCat;
    });
  }, [qualifyingCutoffs, qualifyingYear, qualifyingCategory]);

  // Filtered Admission Cutoffs
  const filteredAdmissionData = useMemo(() => {
    return admissionCutoffs.filter((item) => {
      const matchYear = String(item.year) === admissionYear;
      const matchAuth = admissionAuthority === 'all' || item.counselling_authority === admissionAuthority;
      const matchQuota = admissionQuota === 'all' || item.quota === admissionQuota;
      const matchCat = admissionCategory === 'all' || item.category.toLowerCase().includes(admissionCategory.toLowerCase());
      const matchCourse = admissionCourse === 'all' || item.course === admissionCourse;
      const matchCollege = !collegeSearch || item.college_name.toLowerCase().includes(collegeSearch.toLowerCase());
      return matchYear && matchAuth && matchQuota && matchCat && matchCourse && matchCollege;
    });
  }, [admissionCutoffs, admissionYear, admissionAuthority, admissionQuota, admissionCategory, admissionCourse, collegeSearch]);

  const resetAdmissionFilters = () => {
    setAdmissionAuthority('all');
    setAdmissionQuota('all');
    setAdmissionCategory('all');
    setAdmissionCourse('all');
    setCollegeSearch('');
  };

  const hasActiveAdmissionFilters = admissionAuthority !== 'all' || admissionQuota !== 'all' || admissionCategory !== 'all' || admissionCourse !== 'all' || collegeSearch !== '';

  // If no cutoffs exist in DB
  if (qualifyingCutoffs.length === 0 && admissionCutoffs.length === 0) {
    if (isNeet) {
      return null;
    }
    return (
      <section id="cutoff-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-brand-600 flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Official Benchmarks</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {examName} Cutoffs & Qualifying Trends
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Category-wise qualifying scores, closing ranks, and previous year benchmark trends.
          </p>
        </div>

        <div className="clay-card rounded-3xl bg-white border border-slate-200/90 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            Official cutoff benchmarks for {examName} will appear here
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Our academic team tracks official announcements and score releases from the conducting commission. Previous year cutoffs will be updated as verified data becomes available.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section id="cutoff-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

      {/* 1. Header */}
      <div className="space-y-1 text-center sm:text-left">
        <div className="text-xs font-extrabold uppercase tracking-wider text-brand-600 flex items-center justify-center sm:justify-start gap-1.5">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Official Benchmarks</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          {isNeet ? 'NEET UG Cutoff & Admission Trends' : `${examName} Cutoff & Closing Trends`}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 max-w-3xl">
          Understand qualifying cutoffs and previous closing benchmarks across categories and stages.
        </p>
      </div>

      {/* 2. Main Cutoff Container */}
      <div className="clay-card rounded-3xl bg-white border border-slate-200/90 overflow-hidden shadow-sm space-y-6 p-5 sm:p-7">

        {/* Navigation Tabs (Qualifying Cutoff vs Admission Cutoff) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center p-1 rounded-2xl bg-slate-100/90 max-w-fit border border-slate-200/70">
            <button
              onClick={() => setActiveTab('qualifying')}
              className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all ${
                activeTab === 'qualifying'
                  ? 'bg-white text-brand-600 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isNeet ? 'Qualifying Cutoff (NTA)' : 'Qualifying Cutoffs'}
            </button>
            {admissionCutoffs.length > 0 && (
              <button
                onClick={() => setActiveTab('admission')}
                className={`px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition-all ${
                  activeTab === 'admission'
                    ? 'bg-white text-brand-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isNeet ? 'Admission Closing Ranks (MCC AIQ)' : 'Final Allocation Ranks'}
              </button>
            )}
          </div>

          <div className="flex items-center space-x-2 text-xs text-slate-500 self-start sm:self-auto">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold">Official Data Verified</span>
          </div>
        </div>

        {/* TAB 1: QUALIFYING CUTOFF */}
        {activeTab === 'qualifying' && (
          <div className="space-y-5 animate-in fade-in duration-150">

            {/* Filter Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
              <div className="flex items-center space-x-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Select Exam Year:
                </span>
                <div className="flex items-center space-x-1.5">
                  {availableQualifyingYears.map((yr) => (
                    <button
                      key={yr}
                      onClick={() => setQualifyingYear(yr)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-black transition-all ${
                        qualifyingYear === yr
                          ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-500">Category:</span>
                <select
                  value={qualifyingCategory}
                  onChange={(e) => setQualifyingCategory(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="all">All Categories</option>
                  <option value="UR">UR / General</option>
                  <option value="EWS">EWS</option>
                  <option value="OBC">OBC</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                  <option value="PwBD">PwBD / PwD</option>
                </select>
              </div>
            </div>

            {/* Qualifying Cutoff Data Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-900 font-black border-b border-slate-200">
                  <tr>
                    <th className="p-3.5 sm:p-4">Category</th>
                    <th className="p-3.5 sm:p-4">Min. Qualifying Percentile / Score</th>
                    <th className="p-3.5 sm:p-4">{isNeet ? 'Cutoff Score Range (Out of 720)' : 'Cutoff Marks / Range'}</th>
                    <th className="p-3.5 sm:p-4">Candidates Qualified</th>
                    <th className="p-3.5 sm:p-4">Year</th>
                    <th className="p-3.5 sm:p-4">Official Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredQualifyingData.length > 0 ? (
                    filteredQualifyingData.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3.5 sm:p-4 font-black text-slate-900">
                          {row.category}
                        </td>
                        <td className="p-3.5 sm:p-4 font-bold text-brand-700 bg-brand-50/40">
                          {row.qualifying_percentile || '—'}
                        </td>
                        <td className="p-3.5 sm:p-4 font-extrabold text-slate-900">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200/80">
                            {row.cutoff_score_range}
                          </span>
                        </td>
                        <td className="p-3.5 sm:p-4 text-slate-700 font-semibold">
                          {row.candidates_qualified ? row.candidates_qualified.toLocaleString('en-IN') : 'Official Bulletin'}
                        </td>
                        <td className="p-3.5 sm:p-4 font-bold text-slate-600">
                          {row.year}
                        </td>
                        <td className="p-3.5 sm:p-4">
                          {row.source_url ? (
                            <a
                              href={row.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand-600 hover:text-brand-700 font-bold inline-flex items-center space-x-1"
                            >
                              <span>{row.source_name || 'Official Portal'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-slate-400 font-medium">{row.source_name || 'Commission Notice'}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500 font-medium">
                        No qualifying cutoff data found for the selected category/year.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* TAB 2: ADMISSION CUTOFF */}
        {activeTab === 'admission' && admissionCutoffs.length > 0 && (
          <div className="space-y-5 animate-in fade-in duration-150">

            {/* Filter Bar */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-100 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">

                {/* Year */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Year
                  </label>
                  <select
                    value={admissionYear}
                    onChange={(e) => setAdmissionYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    {availableAdmissionYears.map((y) => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>

                {/* Course/Post */}
                {availableCourses.length > 0 && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      {isNeet ? 'Course' : 'Post / Discipline'}
                    </label>
                    <select
                      value={admissionCourse}
                      onChange={(e) => setAdmissionCourse(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="all">All</option>
                      {availableCourses.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Category */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Category
                  </label>
                  <select
                    value={admissionCategory}
                    onChange={(e) => setAdmissionCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="all">All Categories</option>
                    <option value="General">General / Open</option>
                    <option value="OBC">OBC</option>
                    <option value="EWS">EWS</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                  </select>
                </div>

                {/* Authority */}
                {availableAuthorities.length > 0 && (
                  <div>
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Authority
                    </label>
                    <select
                      value={admissionAuthority}
                      onChange={(e) => setAdmissionAuthority(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      <option value="all">All Authorities</option>
                      {availableAuthorities.map((a) => (
                        <option key={a} value={a}>{a}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Search */}
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    {isNeet ? 'Search College' : 'Search Department / Cadre'}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={isNeet ? "e.g. AIIMS, MAMC..." : "e.g. Revenue, Executive..."}
                      value={collegeSearch}
                      onChange={(e) => setCollegeSearch(e.target.value)}
                      className="w-full pl-3 pr-8 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5" />
                  </div>
                </div>

              </div>

              {hasActiveAdmissionFilters && (
                <div className="pt-2 flex justify-end">
                  <button
                    onClick={resetAdmissionFilters}
                    className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center space-x-1"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Filters</span>
                  </button>
                </div>
              )}

            </div>

            {/* Admission Cutoff Data Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-slate-100 text-slate-900 font-black border-b border-slate-200">
                  <tr>
                    <th className="p-3.5 sm:p-4 min-w-[200px]">{isNeet ? 'College / Institute' : 'Service / Department'}</th>
                    <th className="p-3.5 sm:p-4">{isNeet ? 'Course' : 'Post'}</th>
                    <th className="p-3.5 sm:p-4">Category</th>
                    <th className="p-3.5 sm:p-4">Round</th>
                    <th className="p-3.5 sm:p-4">Closing Rank / Score</th>
                    <th className="p-3.5 sm:p-4">Authority Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredAdmissionData.length > 0 ? (
                    filteredAdmissionData.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="p-3.5 sm:p-4 font-black text-slate-900">
                          {row.college_name}
                        </td>
                        <td className="p-3.5 sm:p-4 font-bold text-brand-700">
                          <span className="px-2 py-0.5 rounded bg-brand-50 border border-brand-200">
                            {row.course}
                          </span>
                        </td>
                        <td className="p-3.5 sm:p-4 font-bold text-slate-800">
                          {row.category}
                        </td>
                        <td className="p-3.5 sm:p-4 font-semibold text-slate-700">
                          {row.round}
                        </td>
                        <td className="p-3.5 sm:p-4 font-black text-slate-900">
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
                            {row.closing_rank ? `Rank ${row.closing_rank.toLocaleString('en-IN')}` : `${row.closing_score} Marks`}
                          </span>
                        </td>
                        <td className="p-3.5 sm:p-4">
                          {row.source_url ? (
                            <a
                              href={row.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-brand-600 hover:text-brand-700 font-bold inline-flex items-center space-x-1"
                            >
                              <span>{row.source_name || 'Official Allotment'}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-slate-400 font-medium">{row.source_name || 'Commission'}</span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500 font-medium">
                        Allocation cutoff data will appear here once officially published.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

          </div>
        )}

        {/* 3. Concept Guidance Card */}
        <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-r from-brand-950 via-slate-900 to-slate-900 text-white space-y-3 shadow-md">
          <div className="flex items-center space-x-2 text-amber-400 font-black text-xs uppercase tracking-wider">
            <HelpCircle className="w-4 h-4" />
            <span>Essential Guidance: Understanding Cutoff Benchmarks</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 text-xs">
            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-1.5">
              <h4 className="text-sm font-black text-white flex items-center justify-between">
                <span>1. Qualifying Screening Cutoff</span>
                <span className="text-[10px] text-brand-300 font-bold">Stage Progression</span>
              </h4>
              <p className="text-slate-300 leading-relaxed">
                {isNeet
                  ? 'The minimum percentile required to qualify for central and state medical counselling.'
                  : `The minimum marks required to clear the screening stage of ${examName} and qualify for subsequent selection rounds.`}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-1.5">
              <h4 className="text-sm font-black text-white flex items-center justify-between">
                <span>2. Final Selection Closing Benchmark</span>
                <span className="text-[10px] text-emerald-300 font-bold">Final Allocation</span>
              </h4>
              <p className="text-slate-300 leading-relaxed">
                {isNeet
                  ? 'The exact All India Rank (AIR) and score at which the last seat was allocated in MCC / State counselling.'
                  : `The score or rank of the last recommended candidate for appointment or service allocation in ${examName}.`}
              </p>
            </div>
          </div>
        </div>

      </div>

    </section>
  );
};

export default ExamCutoffSection;
