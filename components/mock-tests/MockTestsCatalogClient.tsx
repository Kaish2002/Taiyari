'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { 
  Clock, 
  Award, 
  Search, 
  ArrowRight, 
  Layers, 
  ChevronRight,
  Target
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { MockTest, Exam } from '@/lib/types';
import { useAuth } from '@/lib/context/AuthContext';
import { resolveCanonicalTargetExam } from '@/lib/utils/personalization';

function MockTestsCatalogContent() {
  const searchParams = useSearchParams();
  const examParam = searchParams.get('exam') || 'all';
  const { profile } = useAuth();

  const [mockTests, setMockTests] = useState<MockTest[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedExamFilter, setSelectedExamFilter] = useState<string>(() => {
    if (examParam && examParam !== 'all') return examParam;
    return 'all';
  });
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchTests = async () => {
      setLoading(true);
      try {
        const [tRes, eRes] = await Promise.all([
          supabase.from('mock_tests').select('*, exam:exams(*)').eq('status', 'published').order('created_at', { ascending: false }),
          supabase.from('exams').select('*').eq('active', true).order('name', { ascending: true }),
        ]);

        if (tRes.data) setMockTests(tRes.data);
        if (eRes.data) setExams(eRes.data);
      } catch (err) {
        console.error('Error fetching mock tests:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTests();
  }, []);

  useEffect(() => {
    if (examParam && examParam !== 'all') {
      setSelectedExamFilter(examParam);
      return;
    }
    if (exams.length > 0 && profile?.target_exams && profile.target_exams.length > 0) {
      const canonicalTarget = resolveCanonicalTargetExam(profile.target_exams, exams);
      if (canonicalTarget?.canonicalSlug) {
        const slug = canonicalTarget.canonicalSlug.toLowerCase();
        if (slug.includes('neet')) setSelectedExamFilter('neet');
        else if (slug.includes('upsc')) setSelectedExamFilter('upsc');
        else if (slug.includes('ssc')) setSelectedExamFilter('ssc');
        else if (slug.includes('cuet')) setSelectedExamFilter('cuet');
      }
    }
  }, [examParam, exams, profile?.target_exams]);

  const filteredTests = useMemo(() => {
    return mockTests.filter((test) => {
      const examSlug = test.exam?.slug?.toLowerCase() || '';
      const examId = test.exam_id?.toLowerCase() || '';

      if (selectedExamFilter !== 'all') {
        const target = selectedExamFilter.toLowerCase();
        if (examId !== target && examSlug !== target && !examSlug.includes(target)) {
          return false;
        }
      }

      if (selectedType !== 'all' && test.test_type !== selectedType) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = test.title.toLowerCase().includes(q);
        const matchDesc = test.description?.toLowerCase().includes(q);
        const matchExam = test.exam?.name?.toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchExam) return false;
      }

      return true;
    });
  }, [mockTests, selectedExamFilter, selectedType, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. HEADER HERO SECTION */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-12 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500">Practice</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">Online Mock Tests</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-bold uppercase tracking-wider">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Authentic CBT Examination Engine</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Online Mock Tests Series
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Take exam-specific CBT mock tests modeled on UPSC CSE, SSC, and NEET patterns with real-time scorecards and weak-area analysis.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
              <Link
                href="/practice-sets"
                className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center justify-center space-x-1.5 shrink-0"
              >
                <Target className="w-3.5 h-3.5 text-emerald-600" />
                <span>Practice Sets →</span>
              </Link>

              <div className="relative w-full md:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search mock tests..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              onClick={() => setSelectedExamFilter('all')}
              className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center space-x-2 border ${
                selectedExamFilter === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200/90'
              }`}
            >
              <Layers className={`w-4 h-4 ${selectedExamFilter === 'all' ? 'text-amber-400' : 'text-slate-500'}`} />
              <span>All Target Exams ({mockTests.length})</span>
            </button>
            {exams.map((exam) => {
              const isSelected = selectedExamFilter.toLowerCase() === exam.slug.toLowerCase() || selectedExamFilter === exam.id;
              return (
                <button
                  key={exam.id}
                  onClick={() => setSelectedExamFilter(exam.slug)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all flex items-center space-x-2 border ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200/90'
                  }`}
                >
                  <span>{exam.name}</span>
                </button>
              );
            })}
          </div>

        </div>
      </section>

      {/* 3. MAIN TESTS CATALOG */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            {[
              { id: 'all', label: 'All Tests' },
              { id: 'full_length', label: 'Full Length Mocks' },
              { id: 'sectional', label: 'Sectional Drills' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setSelectedType(t.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  selectedType === t.id
                    ? 'bg-brand-600 text-white shadow-2xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <span className="text-xs text-slate-500 font-medium">
            Showing <strong>{filteredTests.length}</strong> active tests
          </span>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-400 space-y-3">
            <div className="w-8 h-8 border-3 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-bold">Loading official mock test series...</p>
          </div>
        ) : filteredTests.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
            <Award className="w-12 h-12 text-slate-300 mx-auto" />
            <h4 className="text-sm font-bold text-slate-800">No mock tests found matching selection</h4>
            <p className="text-xs text-slate-500">Try switching your exam filter to view all available tests.</p>
            <button
              onClick={() => {
                setSelectedExamFilter('all');
                setSelectedType('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold mt-2"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTests.map((test) => {
              const examSlug = test.exam?.slug?.toLowerCase() || '';
              
              let examBadge = 'bg-slate-100 text-slate-800 border-slate-200';
              let examName = test.exam?.name || 'All India Mock';
              if (examSlug.includes('neet')) {
                examBadge = 'bg-emerald-50 text-emerald-800 border-emerald-200';
                examName = 'NEET UG 2026';
              } else if (examSlug.includes('upsc')) {
                examBadge = 'bg-amber-50 text-amber-800 border-amber-200';
                examName = 'UPSC CSE 2026';
              } else if (examSlug.includes('ssc')) {
                examBadge = 'bg-indigo-50 text-indigo-800 border-indigo-200';
                examName = 'SSC CGL / CHSL';
              } else if (examSlug.includes('cuet')) {
                examBadge = 'bg-sky-50 text-sky-800 border-sky-200';
                examName = 'CUET UG 2026';
              }

              return (
                <div
                  key={test.id}
                  className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-amber-400 hover:shadow-xl transition-all flex flex-col justify-between space-y-5 group"
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${examBadge}`}>
                        {examName}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                        <span>Active CBT</span>
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-brand-600 transition-colors leading-snug">
                        <Link href={`/mock-tests/${test.id}`}>
                          {test.title}
                        </Link>
                      </h3>
                      <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {test.description || 'Full syllabus official pattern simulation with negative marking and detailed analytical scorecard.'}
                      </p>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">DURATION</span>
                        <span className="font-black text-slate-900">{test.duration_minutes} Mins</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">MAX MARKS</span>
                        <span className="font-black text-slate-900">{test.total_marks}M</span>
                      </div>
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-[10px] font-bold text-slate-400 uppercase block">NEGATIVE</span>
                        <span className="font-black text-rose-600">-{test.default_negative_marks || '0.50'}</span>
                      </div>
                    </div>

                  </div>

                  <div className="pt-2 flex gap-2">
                    <Link
                      href={`/mock-tests/${test.id}`}
                      className="flex-1 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs text-center transition-colors"
                    >
                      Instructions
                    </Link>
                    <Link
                      href={`/mock-tests/${test.id}`}
                      className="flex-1 py-3 rounded-2xl bg-slate-900 hover:bg-amber-500 hover:text-slate-950 text-white font-black text-xs text-center flex items-center justify-center space-x-1.5 transition-all shadow-sm group-hover:shadow-md"
                    >
                      <span>Attempt Mock</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </main>

    </div>
  );
}

export function MockTestsCatalogClient() {
  return (
    // The fallback is what the server sends (the filters read the URL), so it carries the heading
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">Online Mock Tests Series</h1>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-600 leading-relaxed">
            Take exam-specific CBT mock tests modeled on UPSC CSE, SSC, and NEET patterns with real-time scorecards and weak-area analysis.
          </p>
        </div>
      }
    >
      <MockTestsCatalogContent />
    </Suspense>
  );
}

export default MockTestsCatalogClient;
