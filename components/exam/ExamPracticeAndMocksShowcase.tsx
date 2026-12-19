'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Clock,
  Layers,
  Target,
  Zap,
} from 'lucide-react';
import { MockTest } from '@/lib/types';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

/**
 * Fetch published practice sets and mock tests for an exam hub.
 */
export async function fetchExamPracticeAndMocksData(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabaseClient: any,
  examId: string
): Promise<{ practiceSets: PublicPracticeSetItem[]; mockTests: MockTest[] }> {
  const [setsRes, mocksRes] = await Promise.all([
    supabaseClient
      .from('practice_sets')
      .select(
        'id, title, slug, description, exam_id, section_id, exam_topic_id, difficulty, set_number, total_questions, duration_minutes, marks_per_question, negative_marks, total_marks, status, published_at, created_at, section:exam_sections(id, name, slug), exam_topic:exam_topics(id, name, slug), practice_set_questions(count)'
      )
      .eq('exam_id', examId)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(6),
    supabaseClient
      .from('mock_tests')
      .select(
        'id, exam_id, title, slug, description, duration_minutes, total_marks, default_positive_marks, default_negative_marks, test_type, difficulty, status, created_at'
      )
      .eq('exam_id', examId)
      .eq('status', 'published')
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  return {
    practiceSets: (setsRes.data || []) as PublicPracticeSetItem[],
    mockTests: (mocksRes.data || []) as MockTest[],
  };
}

interface ExamPracticeAndMocksShowcaseProps {
  sectionId: string;
  examSlug: string;
  examName: string;
  emptyTitle: string;
  emptySubtitle: string;
  practiceSets?: PublicPracticeSetItem[];
  mockTests?: MockTest[];
}

export const ExamPracticeAndMocksShowcase: React.FC<ExamPracticeAndMocksShowcaseProps> = ({
  sectionId,
  examSlug,
  examName,
  emptyTitle,
  emptySubtitle,
  practiceSets = [],
  mockTests = [],
}) => {
  if (practiceSets.length === 0 && mockTests.length === 0) {
    return (
      <section id={sectionId} className="scroll-mt-20">
        <SectionComingSoon
          isEmbedded={true}
          title={emptyTitle}
          subtitle={emptySubtitle}
          backUrl={`/exams/${examSlug}`}
          backText={`Back to ${examName} Hub`}
        />
      </section>
    );
  }

  return (
    <section id={sectionId} className="scroll-mt-20 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200/80 text-amber-800 text-xs font-bold uppercase tracking-wider">
            <Target className="w-3.5 h-3.5 text-amber-600" />
            <span>Practice Sets & CBT Mock Tests</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {examName} Practice Sets & Mock Tests
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Attempt curated section practice sets and full-pattern mock simulations with scorecards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href={`/practice-sets?exam=${examSlug}`}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center space-x-1.5"
          >
            <Layers className="w-3.5 h-3.5 text-brand-600" />
            <span>All Practice Sets</span>
          </Link>
          <Link
            href={`/mock-tests?exam=${examSlug}`}
            className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center space-x-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-amber-400" />
            <span>All CBT Mocks</span>
          </Link>
        </div>
      </div>

      {practiceSets.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-black text-slate-900">
            Curated Practice Sets ({practiceSets.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {practiceSets.map((ps) => {
              const qCount = ps.practice_set_questions?.[0]?.count ?? ps.total_questions ?? 0;
              return (
                <Link
                  key={ps.id}
                  href={`/practice-sets/${ps.slug || ps.id}`}
                  className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-extrabold uppercase px-2 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200/70">
                        {ps.section?.name || examName}
                      </span>
                      <span className="text-slate-500 font-bold uppercase">
                        {ps.difficulty || 'medium'}
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2">
                      {ps.title}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {qCount} Questions • {ps.duration_minutes || 15} Mins • +{ps.marks_per_question ?? 2} / -{ps.negative_marks ?? 0.5}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-brand-600">
                    <span className="flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" />
                      <span>Solve Set</span>
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {mockTests.length > 0 && (
        <div className="space-y-4">
          <h3 className="text-lg font-black text-slate-900">
            CBT Mock Tests ({mockTests.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {mockTests.map((test) => (
              <Link
                key={test.id}
                href={`/mock-tests/${test.id}`}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-amber-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70">
                      {test.test_type === 'full_length' ? 'Full Length' : 'Sectional Mock'}
                    </span>
                    <span className="text-slate-500 font-bold">
                      {test.duration_minutes} Mins
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2">
                    {test.title}
                  </h4>
                  <p className="text-xs text-slate-500">
                    {test.total_marks} Marks • +{test.default_positive_marks} / -{test.default_negative_marks}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-900 group-hover:text-brand-600">
                  <span>Attempt Mock Test</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};

export default ExamPracticeAndMocksShowcase;
