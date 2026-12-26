'use client';

import React, { useEffect, useMemo, useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clock,
  Layers,
  RotateCcw,
  Search,
  Target,
  Zap,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { Exam } from '@/lib/types';

export interface PublicPracticeSetItem {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  exam_id?: string | null;
  section_id?: string | null;
  exam_topic_id?: string | null;
  difficulty?: string | null;
  set_number?: number | null;
  total_questions?: number | null;
  duration_minutes?: number | null;
  marks_per_question?: number | null;
  negative_marks?: number | null;
  total_marks?: number | null;
  status?: string | null;
  published_at?: string | null;
  created_at?: string;
  exam?: { id: string; name: string; slug: string } | null;
  section?: {
    id: string;
    name: string;
    slug: string;
    stage?: { id: string; name: string } | null;
  } | null;
  exam_topic?: { id: string; name: string; slug: string } | null;
  practice_set_questions?: Array<{ count: number }>;
}

interface SectionOption {
  id: string;
  exam_id: string;
  name: string;
  slug: string;
}

function PracticeSetsCatalogContent() {
  const searchParams = useSearchParams();
  const examParam = searchParams.get('exam') || 'all';
  const sectionParam = searchParams.get('section') || 'all';

  const [practiceSets, setPracticeSets] = useState<PublicPracticeSetItem[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [selectedExam, setSelectedExam] = useState<string>(examParam);
  const [selectedSection, setSelectedSection] = useState<string>(sectionParam);
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const loadSets = async () => {
      setLoading(true);
      try {
        const [setsRes, examsRes, secRes] = await Promise.all([
          supabase
            .from('practice_sets')
            .select(
              'id, title, slug, description, exam_id, section_id, exam_topic_id, difficulty, set_number, total_questions, duration_minutes, marks_per_question, negative_marks, total_marks, status, published_at, created_at, exam:exams(id, name, slug), section:exam_sections(id, name, slug, stage:exam_stages(id, name)), exam_topic:exam_topics(id, name, slug), practice_set_questions(count)'
            )
            .eq('status', 'published')
            .order('created_at', { ascending: false }),
          supabase.from('exams').select('*').eq('active', true).order('name', { ascending: true }),
          supabase
            .from('exam_sections')
            .select('id, exam_id, name, slug')
            .eq('is_active', true)
            .order('display_order', { ascending: true })
            .order('name', { ascending: true }),
        ]);

        if (setsRes.data) setPracticeSets(setsRes.data as unknown as PublicPracticeSetItem[]);
        if (examsRes.data) setExams(examsRes.data as Exam[]);
        if (secRes.data) setSections(secRes.data as SectionOption[]);
      } catch (err) {
        console.error('Error loading practice sets catalog:', err);
      } finally {
        setLoading(false);
      }
    };

    loadSets();
  }, []);

  useEffect(() => {
    if (examParam) setSelectedExam(examParam);
  }, [examParam]);

  useEffect(() => {
    if (sectionParam) setSelectedSection(sectionParam);
  }, [sectionParam]);

  const availableSections = useMemo(() => {
    if (selectedExam === 'all') return sections;
    const matchedExam = exams.find(
      (e) =>
        e.id === selectedExam ||
        e.slug.toLowerCase() === selectedExam.toLowerCase() ||
        e.slug.toLowerCase().includes(selectedExam.toLowerCase())
    );
    if (!matchedExam) return sections;
    return sections.filter((s) => s.exam_id === matchedExam.id);
  }, [sections, exams, selectedExam]);

  const filteredSets = useMemo(() => {
    return practiceSets.filter((ps) => {
      if (selectedExam !== 'all') {
        const target = selectedExam.toLowerCase();
        const examSlug = ps.exam?.slug?.toLowerCase() || '';
        const examId = ps.exam_id?.toLowerCase() || '';
        if (examId !== target && examSlug !== target && !examSlug.includes(target)) {
          return false;
        }
      }

      if (selectedSection !== 'all') {
        const targetSec = selectedSection.toLowerCase();
        const secSlug = ps.section?.slug?.toLowerCase() || '';
        if (ps.section_id?.toLowerCase() !== targetSec && secSlug !== targetSec) {
          return false;
        }
      }

      if (selectedDifficulty !== 'all') {
        if ((ps.difficulty || 'medium').toLowerCase() !== selectedDifficulty) {
          return false;
        }
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = [
          ps.title,
          ps.description,
          ps.exam?.name,
          ps.section?.name,
          ps.exam_topic?.name,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [practiceSets, selectedExam, selectedSection, selectedDifficulty, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-12 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-slate-500">Practice</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">Practice Sets</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs font-bold uppercase tracking-wider">
                <Target className="w-3.5 h-3.5 text-emerald-600" />
                <span>Curated Subject & Topic Sets</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                Interactive Practice Sets
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Timed, exam-aligned question sets for UPSC, SSC and NEET with instant verification and detailed solutions.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <Link
                href="/pyqs/practice"
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center space-x-1.5 transition-colors"
              >
                <Zap className="w-3.5 h-3.5 text-amber-500" />
                <span>Custom Topic Drill</span>
              </Link>
              <Link
                href="/pyqs"
                className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center space-x-1.5 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>PYQ Archive</span>
              </Link>
            </div>
          </div>

          {/* Exam Filter Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setSelectedExam('all');
                setSelectedSection('all');
              }}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                selectedExam === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              All Target Exams ({practiceSets.length})
            </button>
            {exams.map((exam) => {
              const count = practiceSets.filter(
                (ps) => ps.exam_id === exam.id || ps.exam?.slug === exam.slug
              ).length;
              const isSelected =
                selectedExam.toLowerCase() === exam.slug.toLowerCase() || selectedExam === exam.id;
              return (
                <button
                  key={exam.id}
                  type="button"
                  onClick={() => {
                    setSelectedExam(exam.slug);
                    setSelectedSection('all');
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    isSelected
                      ? 'bg-brand-600 text-white shadow-xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {exam.name} ({count})
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Search & Cascading Filter Bar */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
            <div className="relative w-full sm:max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search practice sets..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/20"
              />
            </div>

            {availableSections.length > 0 && (
              <select
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 max-w-56"
              >
                <option value="all">All Sections</option>
                {availableSections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    {sec.name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={selectedDifficulty}
              onChange={(e) => setSelectedDifficulty(e.target.value)}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-900">{filteredSets.length}</strong> live practice sets
            </span>
            {(selectedExam !== 'all' ||
              selectedSection !== 'all' ||
              selectedDifficulty !== 'all' ||
              searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedExam('all');
                  setSelectedSection('all');
                  setSelectedDifficulty('all');
                  setSearchQuery('');
                }}
                className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 rounded-lg font-bold flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="py-20 text-center text-slate-400 space-y-3">
            <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-bold">Loading practice sets...</p>
          </div>
        ) : filteredSets.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-3">
            <Layers className="w-10 h-10 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-900">No Published Practice Sets Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Try clearing your filters, or build a custom drill directly from the question bank.
            </p>
            <div className="pt-2 flex justify-center gap-2">
              <Link
                href="/pyqs/practice"
                className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
              >
                Launch Custom Drill
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredSets.map((ps) => {
              const attachedCount = ps.practice_set_questions?.[0]?.count ?? ps.total_questions ?? 0;
              const diff = (ps.difficulty || 'medium').toLowerCase();
              const diffStyle =
                diff === 'easy'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : diff === 'hard'
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200';
              const targetHref = `/practice-sets/${ps.slug || ps.id}`;

              return (
                <div
                  key={ps.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-4 group"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                        {ps.exam?.name || 'Exam Set'}
                      </span>
                      <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full border ${diffStyle}`}>
                        {diff}
                      </span>
                    </div>

                    <div>
                      <Link href={targetHref}>
                        <h2 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors leading-snug">
                          {ps.title}
                        </h2>
                      </Link>
                      {ps.description && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ps.description}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {ps.section?.stage?.name && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                          {ps.section.stage.name}
                        </span>
                      )}
                      {ps.section?.name && (
                        <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 font-semibold">
                          {ps.section.name}
                        </span>
                      )}
                      {ps.exam_topic?.name && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                          {ps.exam_topic.name}
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-1 text-center text-[11px]">
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 font-bold uppercase block text-[9px]">Questions</span>
                        <span className="font-black text-slate-900">{attachedCount}</span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 font-bold uppercase block text-[9px]">Time</span>
                        <span className="font-black text-slate-900 flex items-center justify-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{ps.duration_minutes || 15}m</span>
                        </span>
                      </div>
                      <div className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                        <span className="text-slate-400 font-bold uppercase block text-[9px]">Marks</span>
                        <span className="font-black text-slate-900">
                          +{ps.marks_per_question ?? 2} / -{ps.negative_marks ?? 0.5}
                        </span>
                      </div>
                    </div>
                  </div>

                  <Link
                    href={targetHref}
                    className="w-full py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-xs transition-all"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Start Practice Set</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

export function PracticeSetsCatalogClient() {
  return (
    // The fallback is what the server sends (the filters read the URL), so it carries the heading
    <Suspense
      fallback={
        <div className="mx-auto min-h-screen max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">Interactive Practice Sets</h1>
          <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-600 leading-relaxed">
            Timed, exam-aligned question sets for UPSC, SSC and NEET with instant verification and detailed solutions.
          </p>
        </div>
      }
    >
      <PracticeSetsCatalogContent />
    </Suspense>
  );
}

export default PracticeSetsCatalogClient;
