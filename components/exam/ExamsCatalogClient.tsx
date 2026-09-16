'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Layers, Search, ArrowRight, Clock, FileText, X, AlertCircle, RotateCcw } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { ExamCategory, Exam } from '@/lib/types';

export function ExamsCatalogClient() {
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedCat, setSelectedCat] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'coming_soon'>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchExamsData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [catRes, examRes] = await Promise.all([
        supabase
          .from('exam_categories')
          .select('*')
          .eq('active', true)
          .order('display_order', { ascending: true }),
        supabase
          .from('exams')
          .select('*, category:exam_categories(*)')
          .eq('active', true)
          .neq('status', 'inactive')
          .order('display_order', { ascending: true })
          .order('name', { ascending: true }),
      ]);

      if (catRes.error) throw catRes.error;
      if (examRes.error) throw examRes.error;

      if (catRes.data) setCategories(catRes.data);
      if (examRes.data) setExams(examRes.data);
    } catch (err: any) {
      console.error('Error fetching exams:', err);
      setError('Unable to load exam catalog. Please check your internet connection.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExamsData();
  }, []);

  const selectedCatObj = categories.find((c) => c.slug === selectedCat);

  const availableStates = Array.from(
    new Set(exams.map((e) => e.state).filter(Boolean))
  ).sort() as string[];

  const filteredExams = exams.filter((exam) => {
    const matchesCat =
      selectedCat === 'all' ||
      exam.category?.slug === selectedCat ||
      (selectedCatObj && exam.secondary_category_ids?.includes(selectedCatObj.id));

    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && exam.status === 'active') ||
      (statusFilter === 'coming_soon' && exam.status === 'coming_soon');

    const matchesState =
      selectedState === 'all' || exam.state === selectedState;

    const matchesSearch =
      exam.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exam.short_code && exam.short_code.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (exam.conducting_body && exam.conducting_body.toLowerCase().includes(searchQuery.toLowerCase())) ||
      exam.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exam.category?.name && exam.category.name.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCat && matchesStatus && matchesState && matchesSearch;
  });

  const getExamCountForCategory = (catSlug: string) => {
    if (catSlug === 'all') return exams.length;
    const cat = categories.find((c) => c.slug === catSlug);
    return exams.filter((e) => e.category?.slug === catSlug || (cat && e.secondary_category_ids?.includes(cat.id))).length;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-10">
      
      {/* Page Header */}
      <div className="space-y-4 text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold uppercase tracking-wider">
          <Layers className="w-3.5 h-3.5" />
          <span>Database-Driven Catalog</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Explore Competitive Exams in India
        </h1>
        <p className="text-sm sm:text-base text-slate-500">
          Find exam syllabus, tier patterns, official PYQs, full mock tests, and curated study notes for SSC, Banking, Railways, Teaching, Medical, and Civil Services.
        </p>

        {/* Search Input */}
        <div className="relative max-w-md mx-auto pt-2">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-5" />
          <input
            type="text"
            placeholder="Search exam (e.g. SSC CGL, IBPS PO, RRB NTPC, NEET, UPSC)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-11 pr-10 py-3 bg-white rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-5 text-slate-400 hover:text-slate-600"
              title="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center justify-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
        <button
          onClick={() => setSelectedCat('all')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
            selectedCat === 'all'
              ? 'bg-slate-900 text-white shadow-sm'
              : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span>All Exams</span>
          <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${selectedCat === 'all' ? 'bg-slate-700 text-slate-200' : 'bg-slate-100 text-slate-600'}`}>
            {getExamCountForCategory('all')}
          </span>
        </button>

        {categories.map((cat) => {
          const isSelected = selectedCat === cat.slug;
          const count = getExamCountForCategory(cat.slug);
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.slug)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center space-x-1.5 ${
                isSelected
                  ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span>{cat.name}</span>
              <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-brand-700 text-brand-100' : 'bg-slate-100 text-slate-600'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sub-Filters: Status Toggle & State Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200/80">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/80 text-xs font-semibold text-slate-600">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              statusFilter === 'all'
                ? 'bg-white text-slate-900 shadow-2xs font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            All ({exams.length})
          </button>
          <button
            onClick={() => setStatusFilter('active')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              statusFilter === 'active'
                ? 'bg-white text-emerald-700 shadow-2xs font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>Live Hubs ({exams.filter((e) => e.status === 'active').length})</span>
          </button>
          <button
            onClick={() => setStatusFilter('coming_soon')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
              statusFilter === 'coming_soon'
                ? 'bg-white text-amber-700 shadow-2xs font-bold'
                : 'hover:text-slate-900'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span>Coming Soon ({exams.filter((e) => e.status === 'coming_soon').length})</span>
          </button>
        </div>

        {(selectedCat === 'state-govt' || selectedCat === 'all') && availableStates.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium">State:</span>
            <select
              value={selectedState}
              onChange={(e) => setSelectedState(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="all">All States & UTs</option>
              {availableStates.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="max-w-md mx-auto p-6 rounded-2xl bg-rose-50 border border-rose-200 text-center space-y-3">
          <div className="inline-flex p-3 rounded-full bg-rose-100 text-rose-600">
            <AlertCircle className="w-6 h-6" />
          </div>
          <p className="text-sm font-bold text-rose-900">{error}</p>
          <button
            onClick={fetchExamsData}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold inline-flex items-center space-x-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retry Connection</span>
          </button>
        </div>
      )}

      {/* Loading Skeleton State */}
      {loading && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="p-6 rounded-2xl bg-white border border-slate-200 animate-pulse space-y-4">
              <div className="flex justify-between items-center">
                <div className="h-5 w-24 bg-slate-200 rounded" />
                <div className="h-4 w-20 bg-slate-100 rounded" />
              </div>
              <div className="h-6 w-3/4 bg-slate-200 rounded" />
              <div className="space-y-2">
                <div className="h-3 w-full bg-slate-100 rounded" />
                <div className="h-3 w-5/6 bg-slate-100 rounded" />
              </div>
              <div className="h-10 w-full bg-slate-100 rounded-xl" />
            </div>
          ))}
        </div>
      )}

      {/* Dynamic Exams Grid */}
      {!loading && !error && filteredExams.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExams.map((exam) => (
            <div
              key={exam.id}
              className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-brand-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-lg">
                    {exam.category?.name || 'National Exam'}
                  </span>
                  {exam.status === 'coming_soon' ? (
                    <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-md font-bold">
                      Coming Soon
                    </span>
                  ) : (
                    <span className="text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md font-bold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live Hub
                    </span>
                  )}
                </div>
                <h3 className="text-xl font-bold text-slate-900">{exam.name}</h3>
                <p className="text-xs sm:text-sm text-slate-500 line-clamp-3 leading-relaxed">
                  {exam.description}
                </p>

                {/* Quick Stats */}
                <div className="pt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  {exam.conducting_body && (
                    <span className="bg-slate-50 px-2 py-0.5 rounded border border-slate-100 text-[11px] font-medium text-slate-600">
                      {exam.conducting_body}
                    </span>
                  )}
                  {exam.state && exam.state !== 'National' && (
                    <span className="bg-slate-50 px-2 py-0.5 rounded border border-slate-100 text-[11px] font-medium text-slate-600">
                      {exam.state}
                    </span>
                  )}
                  {exam.status === 'active' && (
                    <>
                      <div className="flex items-center gap-1 ml-auto">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span>PYQs</span>
                      </div>
                      <span>•</span>
                      <div className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>Mocks</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              <Link
                href={`/exams/${exam.slug}`}
                className={`w-full py-2.5 rounded-xl font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 ${
                  exam.status === 'coming_soon'
                    ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    : 'bg-brand-50 hover:bg-brand-600 hover:text-white text-brand-700'
                }`}
              >
                <span>{exam.status === 'coming_soon' ? 'View Details & Syllabus' : 'View Exam Hub'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredExams.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-slate-200 space-y-4 max-w-md mx-auto">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Search className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-bold text-slate-800">No exams match your search</p>
            <p className="text-xs text-slate-400">
              {searchQuery ? `No results found for "${searchQuery}".` : 'No exams found in this category yet.'}
            </p>
          </div>
          <button
            onClick={() => {
              setSelectedCat('all');
              setSearchQuery('');
            }}
            className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}

    </div>
  );
}

export default ExamsCatalogClient;
