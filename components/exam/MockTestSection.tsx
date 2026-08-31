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

  // Fallback tests representation if not yet seeded
  const displayTests: MockTest[] = mockTests && mockTests.length > 0 ? mockTests : [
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
  ];

  return (
    <section id="mock-tests-preview" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
            <span>NTA-Pattern CBT Simulation</span>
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-3xl bg-white border border-slate-200 animate-pulse h-64" />
          ))}
        </div>
      ) : displayTests.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {displayTests.map((test) => {
            const isFullLength = test.test_type === 'full_length';
            const totalQuestionsCount = test.sections_config?.reduce((acc, s) => acc + (s.questions_count || 0), 0) || (isNeet && isFullLength ? 180 : 45);

            return (
              <div
                key={test.id}
                className="clay-card p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-amber-400 hover:shadow-xl transition-all duration-200 flex flex-col justify-between space-y-5 group"
              >
                <div className="space-y-4">
                  
                  {/* Top Badges */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider border ${
                      isFullLength 
                        ? 'bg-amber-50 text-amber-800 border-amber-200' 
                        : 'bg-brand-50 text-brand-700 border-brand-200'
                    }`}>
                      {test.test_type.replace('_', ' ')}
                    </span>

                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      <span>Free Practice</span>
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1.5">
                    <h3 className="text-base sm:text-lg font-black text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2">
                      {test.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {test.description}
                    </p>
                  </div>

                  {/* Test Parameters Grid */}
                  <div className="grid grid-cols-2 gap-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-100 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Questions</span>
                      <span className="font-extrabold text-slate-900">{totalQuestionsCount} Qs</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Marks</span>
                      <span className="font-extrabold text-slate-900">{test.total_marks} Marks</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Duration</span>
                      <span className="font-extrabold text-slate-900">{test.duration_minutes} Minutes</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Negative Marking</span>
                      <span className="font-bold text-rose-600">-{test.default_negative_marks || 1.0} Mark</span>
                    </div>
                  </div>

                  {/* Subjects / Sections Covered */}
                  {test.sections_config && test.sections_config.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Included Sections
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {test.sections_config.map((s, sidx) => (
                          <span
                            key={sidx}
                            className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-white border border-slate-200 text-slate-700 shadow-xs"
                          >
                            {s.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

                {/* Card Action Button */}
                <div className="pt-2 border-t border-slate-100">
                  <Link
                    href={`/mock-tests/${test.id}`}
                    className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-sm shadow-amber-500/20 group-hover:shadow-md"
                  >
                    <span>Start Test</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-3 max-w-md mx-auto p-6">
          <Clock className="w-12 h-12 text-slate-300 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">
            No mock tests available yet.
          </h4>
          <p className="text-xs text-slate-400">
            We are designing full CBT mock tests matching the latest official syllabus. New tests will be uploaded shortly.
          </p>
        </div>
      )}

    </section>
  );
};

export default MockTestSection;
