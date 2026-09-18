'use client';

import React from 'react';
import Link from 'next/link';
import {
  Clock,
  Award,
  Play,
  CheckCircle,
  FileText,
  ArrowRight,
  Zap,
  ShieldCheck,
  Sparkles,
  Layers
} from 'lucide-react';
import { MockTest } from '@/lib/types';

interface MockTestSectionProps {
  examSlug: string;
  examName: string;
  mockTests: MockTest[];
  loading?: boolean;
}

export const MockTestSection: React.FC<MockTestSectionProps> = ({
  examSlug,
  examName,
  mockTests,
  loading = false,
}) => {
  const isNeet = examSlug === 'neet' || examName.toLowerCase().includes('neet');

  // Fallback tests representation strictly for NEET when unseeded
  const displayTests: MockTest[] = mockTests && mockTests.length > 0
    ? mockTests
    : isNeet ? [
    {
      id: '55555555-5555-5555-5555-555555555504',
      exam_id: '1',
      title: 'NEET UG 2026 All India Full Mock Test #1',
      slug: 'neet-ug-2026-all-india-full-mock-1',
      description: 'Complete exam-pattern full syllabus test with 180 questions across Physics, Chemistry, Botany, and Zoology.',
      duration_minutes: 200,
      total_marks: 720,
      default_positive_marks: 4,
      default_negative_marks: 1,
      test_type: 'full_length',
      difficulty: 'moderate',
      status: 'published',
      instructions: 'Standard NTA NEET UG instructions.',
      sections_config: [
        { name: 'Physics', marks: 180, questions_count: 45 },
        { name: 'Chemistry', marks: 180, questions_count: 45 },
        { name: 'Botany', marks: 180, questions_count: 45 },
        { name: 'Zoology', marks: 180, questions_count: 45 }
      ],
      published_at: new Date().toISOString()
    },
    {
      id: '55555555-5555-5555-5555-555555555505',
      exam_id: '1',
      title: 'NEET Biology High-Yield Master Test: Genetics & Human Physiology',
      slug: 'neet-biology-genetics-physiology-speed-test',
      description: 'Sectional mock test covering high-weightage NCERT biology chapters for speed and pinpoint accuracy.',
      duration_minutes: 45,
      total_marks: 180,
      default_positive_marks: 4,
      default_negative_marks: 1,
      test_type: 'sectional',
      difficulty: 'moderate',
      status: 'published',
      instructions: '45 Questions in 45 Minutes.',
      sections_config: [{ name: 'Biology', marks: 180, questions_count: 45 }],
      published_at: new Date().toISOString()
    }
  ] : [];

  return (
    <section id="mock-tests-preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>{isNeet ? 'NTA-Pattern CBT Simulation' : 'Exam-Pattern CBT Simulation'}</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {isNeet ? 'NEET Mock Tests & Sectional Series' : `${examName} Mock Tests`}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Real test interface with sectional timers, negative marking calculations, and complete step-by-step solutions.
          </p>
        </div>

        <Link
          href={`/mock-tests`}
          className="inline-flex items-center space-x-1.5 text-xs sm:text-sm font-bold text-brand-600 hover:text-brand-700 transition-colors self-start sm:self-auto"
        >
          <span>Explore All CBT Tests</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="p-7 rounded-3xl bg-white border border-slate-200 animate-pulse space-y-4 h-64" />
          ))}
        </div>
      ) : displayTests.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayTests.map((test) => {
            const isFullLength = test.test_type === 'full_length';
            const totalQuestionsCount = test.sections_config?.reduce((acc, s) => acc + (s.questions_count || 0), 0) || (isNeet && isFullLength ? 180 : 100);

            return (
              <div
                key={test.id}
                className="clay-card p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-xl transition-all duration-200 flex flex-col justify-between space-y-6 group"
              >
                <div className="space-y-4">

                  {/* Top Badge & Test Format Tag */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-3 py-1 rounded-xl text-xs font-black uppercase tracking-wider ${
                      isFullLength
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    }`}>
                      {isFullLength ? 'Full Syllabus Mock' : 'Sectional Focus'}
                    </span>

                    <div className="flex items-center space-x-1.5 text-xs font-bold text-slate-500">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      <span>Verified Solution Key</span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-2">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900 group-hover:text-brand-600 transition-colors">
                      {test.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {test.description}
                    </p>
                  </div>

                  {/* Key Stats Bar */}
                  <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs">
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Duration</span>
                      <span className="font-extrabold text-slate-900">{test.duration_minutes} Mins</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Questions</span>
                      <span className="font-extrabold text-slate-900">{totalQuestionsCount} Qs</span>
                    </div>
                    <div>
                      <span className="text-[10px] uppercase text-slate-400 font-bold block">Max Marks</span>
                      <span className="font-extrabold text-brand-600">{test.total_marks} Marks</span>
                    </div>
                  </div>

                  {/* Section Breakdown Pills */}
                  {test.sections_config && test.sections_config.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {test.sections_config.map((sec, sidx) => (
                        <span key={sidx} className="px-2.5 py-1 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-700">
                          {sec.name} ({sec.questions_count || sec.marks}M)
                        </span>
                      ))}
                    </div>
                  )}

                </div>

                {/* Card Action Controls */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-xs text-slate-500 font-medium">
                    Marking: <span className="font-bold text-emerald-600">+{test.default_positive_marks || 4}</span> / <span className="font-bold text-rose-600">-{test.default_negative_marks || 1}</span>
                  </div>

                  <Link
                    href={`/mock-tests/${test.slug || test.id}`}
                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-brand-600 text-white font-black text-xs transition-all shadow-sm group-hover:scale-[1.02] flex items-center space-x-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Start Test</span>
                  </Link>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="clay-card rounded-3xl bg-white border border-slate-200/90 p-8 sm:p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Clock className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-base font-bold text-slate-900">
              {examName} Full-Length CBT Tests in Curation
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Our academic team is developing authentic full-length mock tests matching the latest official pattern and negative marking for {examName}.
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <a
              href="#pyq-experience"
              className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition-all shadow-sm"
            >
              Practice Verified PYQs
            </a>
            <Link
              href="/mock-tests"
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
            >
              View Live Tests
            </Link>
          </div>
        </div>
      )}

    </section>
  );
};

export default MockTestSection;
