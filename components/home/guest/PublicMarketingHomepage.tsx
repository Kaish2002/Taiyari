'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Clock,
  Sparkles,
  BookOpen,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  Layers,
  HelpCircle,
  FileCheck,
  Zap,
  GraduationCap,
  BookMarked,
  ExternalLink,
  Target,
  CheckCircle2,
  Download,
} from 'lucide-react';
import { Exam, MockTest, Question, CurrentAffairsItem, LiveForm } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { MobilePYQCard } from '@/components/home/mobile/MobilePYQCard';
import { MobileMockCard } from '@/components/home/mobile/MobileMockCard';
import { MobileSubjectCard } from '@/components/home/mobile/MobileSubjectCard';
import { MobileLiveFormCard } from '@/components/home/mobile/MobileLiveFormCard';
import { MobileCurrentAffairsCard } from '@/components/home/mobile/MobileCurrentAffairsCard';
import { ExamSelectionModal, ExamActionIntent } from '@/components/exam/ExamSelectionModal';
import { LiveResultUpdate } from '@/components/home/LiveResultUpdate';
import { getSubjectDrillTheme } from '@/components/home/subjectDrillTheme';
import { LastDateReminder } from '@/components/live-forms/LastDateReminder';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

interface PublicMarketingHomepageProps {
  displayPYQs: Question[];
  displayMocks: MockTest[];
  examSubjects: { id?: string; name: string; slug?: string; topicNames: string[] }[];
  displayLiveForms: LiveForm[];
  displayCurrentAffairs: CurrentAffairsItem[];
  exams: Exam[];
}

export const PublicMarketingHomepage: React.FC<PublicMarketingHomepageProps> = ({
  displayPYQs,
  displayMocks,
  examSubjects,
  displayLiveForms,
  displayCurrentAffairs,
  exams,
}) => {
  const [activePill, setActivePill] = useState<string>('pyqs');
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [isExamModalOpen, setIsExamModalOpen] = useState<boolean>(false);
  const [modalIntent, setModalIntent] = useState<ExamActionIntent>('practice');

  const openExamSelector = (intent: ExamActionIntent) => {
    setModalIntent(intent);
    setIsExamModalOpen(true);
  };

  const explorePills = [
    { name: 'PYQs', href: '/pyqs', icon: FileText, id: 'pyqs' },
    { name: 'Practice Sets', href: '/practice-sets', icon: Target, id: 'practice-sets' },
    { name: 'Mock Tests', href: '/mock-tests', icon: Clock, id: 'mock-tests' },
    { name: 'Subject Tests', href: '/pyqs/practice?mode=subject', icon: Layers, id: 'subject-tests' },
    { name: 'Topic Drills', href: '/pyqs/practice?mode=adaptive', icon: Sparkles, id: 'topic-drills' },
    { name: 'Exam Hub', href: '/exams', icon: GraduationCap, id: 'exam-hub' },
    { name: 'Study Material', href: '/study-material', icon: BookOpen, id: 'study-material' },
    { name: 'Live Forms', href: '/live-forms', icon: FileCheck, id: 'live-forms', isLive: true },
    { name: 'Current Affairs', href: '/current-affairs', icon: Sparkles, id: 'current-affairs' },
  ];

  const faqs = [
    {
      q: 'How realistic are TaiyariBook mock tests compared to actual exams?',
      a: 'TaiyariBook examination engine strictly mirrors the official CBT interfaces used by SSC, TCS, NTA, and IBPS. It incorporates accurate section timers, palette states, negative marking schemes, and question weightages.',
    },
    {
      q: 'Are the Previous Year Questions (PYQs) verified with official answer keys?',
      a: 'Yes, every PYQ is sourced from official shift papers and cross-verified against official final answer keys with detailed step-by-step solutions.',
    },
    {
      q: 'How does target-exam personalization work?',
      a: 'Once you sign in and choose your target exam, your dashboard, practice drills, mock series, and question feeds automatically filter to your selected exam curriculum.',
    },
    {
      q: 'Is TaiyariBook free to use?',
      a: 'Yes! Core mock tests, PYQ practice sets, live forms notifications, daily current affairs, and study materials are freely accessible for all registered aspirants.',
    },
  ];

  return (
    <div className="space-y-8 sm:space-y-12 lg:space-y-16">
      {/* 1. PRIMARY PREPARATION ACTIONS (4-COLUMN ACTION GRID) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4 pt-2">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 mb-1">
              <Target className="w-4 h-4 text-indigo-600" />
              <span>PRIMARY PREPARATION ACTIONS</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              What do you want to practice today?
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-400 hidden sm:inline-block">Choose your study mode</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Practice MCQs */}
          <button
            type="button"
            onClick={() => openExamSelector('practice')}
            className="p-5 rounded-3xl bg-indigo-50/60 border border-indigo-100/90 hover:border-indigo-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs group hover:shadow-md text-left cursor-pointer"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-indigo-200/80 text-indigo-600 flex items-center justify-center shadow-xs">
                <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 bg-indigo-100/70 px-2 py-0.5 rounded-md">
                  Chapter & Topic
                </span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-indigo-900 transition-colors mt-1">
                  Practice MCQs
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Topic-wise drills, difficulty-based practice, and high-yield question sets.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-indigo-100/80">
              <div className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-xs flex items-center justify-between shadow-md shadow-indigo-500/25 group-hover:shadow-indigo-500/40 transition-all">
                <span>Start MCQs Drill</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </div>
          </button>

          {/* Card 2: Shift PYQs */}
          <button
            type="button"
            onClick={() => openExamSelector('pyqs')}
            className="p-5 rounded-3xl bg-blue-50/60 border border-blue-100/90 hover:border-blue-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs group hover:shadow-md text-left cursor-pointer"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white border border-blue-200/80 text-blue-600 flex items-center justify-center shadow-xs">
                  <BookOpen className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded-md">
                  100% Verified
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded-md">
                  Authentic Papers
                </span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-blue-900 transition-colors mt-1">
                  Shift-wise PYQs
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Real exam shifts cross-verified against official final answer keys with solutions.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-blue-100/80">
              <div className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold text-xs flex items-center justify-between shadow-md shadow-blue-500/25 group-hover:shadow-blue-500/40 transition-all">
                <span>Solve Authentic Shifts</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </div>
          </button>

          {/* Card 3: CBT Mock Tests */}
          <button
            type="button"
            onClick={() => openExamSelector('mocks')}
            className="p-5 rounded-3xl bg-amber-50/70 border border-amber-100/90 hover:border-amber-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs group hover:shadow-md text-left cursor-pointer"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white border border-amber-200/80 text-amber-600 flex items-center justify-center shadow-xs">
                  <Clock className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-950 bg-amber-500 px-2 py-0.5 rounded-md">
                  All-India CBT
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-800 bg-amber-100/80 px-2 py-0.5 rounded-md">
                  Real Exam Simulation
                </span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-amber-900 transition-colors mt-1">
                  CBT Mock Tests
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Official timers, negative marking, question palettes, and All-India ranks.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-amber-100/80">
              <div className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950 font-black text-xs flex items-center justify-between shadow-md shadow-amber-500/25 group-hover:shadow-amber-500/40 transition-all">
                <span>Attempt Full CBT Mock</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </div>
          </button>

          {/* Card 4: Download PYQ PDFs */}
          <button
            type="button"
            onClick={() => openExamSelector('pdf')}
            className="p-5 rounded-3xl bg-cyan-50/60 border border-cyan-100/90 hover:border-cyan-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs group hover:shadow-md text-left cursor-pointer"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-white border border-cyan-200/80 text-cyan-600 flex items-center justify-center shadow-xs">
                  <Download className="w-6 h-6 stroke-[2.5]" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-cyan-800 bg-cyan-100/80 px-2 py-0.5 rounded-md">
                  Demo PDF
                </span>
              </div>
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-800 bg-cyan-100/70 px-2 py-0.5 rounded-md">
                  Offline Study
                </span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-cyan-900 transition-colors mt-1">
                  Download PYQ PDFs
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mt-1">
                  Clean, print-friendly PDF of verified shift questions and official answer keys.
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-cyan-100/80">
              <div className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-600 via-teal-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white font-bold text-xs flex items-center justify-between shadow-md shadow-cyan-500/25 group-hover:shadow-cyan-500/40 transition-all">
                <span>Download Demo PDF</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform" />
              </div>
            </div>
          </button>
        </div>
      </section>

      {/* 2. CONCEPT MASTERY & UPDATES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <div className="flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 mb-1">
              <BookMarked className="w-4 h-4 text-emerald-600" />
              <span>CONCEPT MASTERY & UPDATES</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">
              Learn, Revise & Stay Updated
            </h2>
          </div>
          <Link
            href="/study-material"
            className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200/90 transition-all text-xs font-bold shadow-2xs hover:shadow-emerald-500/20 hover:-translate-y-0.5 active:translate-y-0"
          >
            <span>Explore Study Library</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/study-material"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-emerald-300 transition-all flex items-center space-x-4 shadow-2xs group"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-emerald-700 transition-colors">Study Material</h4>
              <p className="text-xs text-slate-400">Comprehensive syllabus notes</p>
            </div>
          </Link>

          <Link
            href="/revision"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-teal-300 transition-all flex items-center space-x-4 shadow-2xs group"
          >
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
              <BookMarked className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-teal-700 transition-colors">Revision Notes</h4>
              <p className="text-xs text-slate-400">Formulas & quick one-liners</p>
            </div>
          </Link>

          <Link
            href="/current-affairs"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-sky-300 transition-all flex items-center space-x-4 shadow-2xs group"
          >
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-sky-700 transition-colors">Daily Current Affairs</h4>
              <p className="text-xs text-slate-400">National, economy & schemes</p>
            </div>
          </Link>

          <Link
            href="/current-affairs/quiz"
            className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-violet-300 transition-all flex items-center space-x-4 shadow-2xs group"
          >
            <div className="w-12 h-12 rounded-2xl bg-violet-50 text-violet-600 border border-violet-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-2xs">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 group-hover:text-violet-700 transition-colors">Daily Speed Quiz</h4>
              <p className="text-xs text-slate-400">10-min daily test capsule</p>
            </div>
          </Link>
        </div>
      </section>

      {/* 3. EXPLORE NAVIGATION PILLS (Hidden on Laptop/Desktop view, kept on mobile) */}
      <section className="md:hidden max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center space-x-2.5 sm:space-x-3 overflow-x-auto pb-2 scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
          {explorePills.map((pill) => {
            const Icon = pill.icon;
            const isActive = activePill === pill.id;
            return (
              <Link
                key={pill.id}
                href={pill.href}
                onClick={() => setActivePill(pill.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl sm:rounded-2xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all shadow-2xs border shrink-0 ${
                  isActive
                    ? 'bg-brand-600 text-white border-brand-600 shadow-brand-500/20'
                    : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200/90'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{pill.name}</span>
                {pill.isLive && (
                  <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[9px] font-black uppercase">
                    Live
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </section>

      {/* 2. SECTION 1: PREVIOUS YEAR QUESTIONS (PYQs) */}
      <section className="bg-blue-50/25 border-y border-blue-100/40 py-5 sm:py-0 sm:bg-transparent sm:border-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3.5 sm:space-y-6">
          <div className="flex flex-row items-end justify-between gap-2">
            <div>
              <div className="flex items-center space-x-1.5 sm:space-x-2 text-blue-600 text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-0.5 sm:mb-1">
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>AUTHENTIC SHIFT PAPERS</span>
              </div>
              <h2 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 leading-tight">
                Previous Year Questions
              </h2>
              <p className="text-[11px] sm:text-sm text-slate-500 line-clamp-1 sm:line-clamp-none mt-0.5">
                Practice verified shift questions with official answer keys and step-by-step solutions.
              </p>
            </div>
            <Link
              href="/pyqs"
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white border border-blue-200/90 transition-all text-xs font-bold shadow-2xs hover:shadow-blue-500/20 hover:-translate-y-0.5 active:translate-y-0 shrink-0 pb-0.5"
            >
              <span>View All PYQs</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile View (< 768px / Horizontal Swipeable Carousel) & Desktop */}
          {displayPYQs.length === 0 ? (
            <SectionComingSoon
              isEmbedded={true}
              title="Previous Year Questions"
              subtitle="Authentic shift-wise question papers with official answer keys and verified solutions are currently being cataloged and verified by our academic team."
              backUrl="/live-forms"
              backText="Explore Live Recruitment Forms"
            />
          ) : (
            <>
              <div className="flex space-x-3 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-4 px-4 pb-2 md:hidden">
                {displayPYQs.map((q) => (
                  <div key={q.id} className="w-[85vw] max-w-[320px] shrink-0 snap-start">
                    <MobilePYQCard question={q} />
                  </div>
                ))}
              </div>

              {/* Desktop / Tablet View (>= 768px) */}
              <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {displayPYQs.map((q) => (
                  <div
                    key={q.id}
                    className="clay-card p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-300 transition-all flex flex-col justify-between space-y-3 shadow-2xs"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-md">
                          {(q.exam?.name || exams.find((e) => e.id === q.exam_id)?.name || 'Competitive Exam')} • {q.subject?.name || 'PYQ'}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400">
                          {q.year ? `${q.year} ${q.shift || ''}` : 'Official PYQ'}
                        </span>
                      </div>

                      <div className="text-xs font-bold text-slate-900 line-clamp-3">
                        <MathRenderer text={q.question_text} />
                      </div>

                      {q.topic?.name && (
                        <span className="text-[10px] text-slate-500 font-medium block">
                          Topic: {q.topic.name}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/pyqs/practice?qid=${q.id}`}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-sky-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-blue-500/20 hover:shadow-blue-500/35 hover:-translate-y-0.5 active:translate-y-0"
                    >
                      <span>Solve Question</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 3. SECTION 2: ALL-INDIA LIVE MOCK TESTS */}
      <section className="bg-amber-50/50 border-y border-amber-100/70 py-6 sm:py-0 sm:bg-transparent sm:border-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3.5 sm:space-y-6">
          <div className="flex flex-row items-end justify-between gap-2">
            <div>
              <div className="flex items-center space-x-1.5 sm:space-x-2 text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-600 mb-0.5 sm:mb-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>FULL-LENGTH SIMULATIONS</span>
              </div>
              <h2 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 leading-tight">
                All-India Live Mock Tests
              </h2>
              <p className="text-[11px] sm:text-sm text-slate-500 line-clamp-1 sm:line-clamp-none mt-0.5">
                CBT testing environment across top competitive exams with official negative marking and percentiles.
              </p>
            </div>
            <Link
              href="/mock-tests"
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-amber-50 hover:bg-amber-500 text-amber-900 hover:text-slate-950 border border-amber-300 transition-all text-xs font-bold shadow-2xs hover:shadow-amber-500/20 hover:-translate-y-0.5 active:translate-y-0 shrink-0 pb-0.5"
            >
              <span>Explore All Mocks</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile View (< 768px / Horizontal Swipeable Carousel) & Desktop */}
          {displayMocks.length === 0 ? (
            <SectionComingSoon
              isEmbedded={true}
              title="All-India Live Mock Tests"
              subtitle="Full-length CBT mock tests matching official exam patterns and negative marking schemes are being prepared."
              backUrl="/live-forms"
              backText="Explore Live Recruitment Forms"
            />
          ) : (
            <>
              <div className="flex space-x-3 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-4 px-4 pb-2 md:hidden">
                {displayMocks.map((test) => (
                  <div key={test.id} className="w-[82vw] max-w-[290px] shrink-0 snap-start">
                    <MobileMockCard
                      test={test}
                      targetExamName="All-India Mock"
                      isPersonalizedMode={false}
                    />
                  </div>
                ))}
              </div>

              {/* Desktop / Tablet View (>= 768px) */}
              <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayMocks.map((test) => (
                  <div
                    key={test.id}
                    className="clay-card p-6 rounded-2xl bg-white border border-slate-200 hover:border-amber-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg">
                          {test.exam?.name || 'All-India CBT Mock'}
                        </span>
                        <span className="text-xs font-bold text-slate-400">{test.duration_minutes} Mins</span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 line-clamp-2">{test.title}</h3>
                      <p className="text-xs text-slate-500 line-clamp-2">
                        {test.description || `Official CBT test series with ${test.total_marks || 200} marks and detailed analytics.`}
                      </p>
                    </div>

                    <div className="pt-2 flex items-center justify-between border-t border-slate-100 text-xs text-slate-500">
                      <span>🎯 {test.total_marks || 200} Total Marks</span>
                      <span className="font-bold text-emerald-600">CBT Active</span>
                    </div>

                    <Link
                      href={`/mock-tests/${test.id}`}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-black text-xs text-center transition-all flex items-center justify-center space-x-1.5 shadow-md shadow-amber-500/25 hover:shadow-amber-500/40 hover:-translate-y-0.5 active:translate-y-0"
                    >
                      <span>Take Mock Test</span>
                      <Clock className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 4. SECTION 3: SUBJECT-WISE & TOPIC-WISE DRILLS */}
      <section className="bg-teal-50/40 border-y border-teal-100/60 py-6 sm:py-0 sm:bg-transparent sm:border-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3.5 sm:space-y-6">
          <div className="flex flex-row items-end justify-between gap-2">
            <div>
              <div className="flex items-center space-x-1.5 sm:space-x-2 text-indigo-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-0.5 sm:mb-1">
                <Layers className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                <span>GRANULAR MASTERY</span>
              </div>
              <h2 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 leading-tight">
                Subject & Topic Practice Drills
              </h2>
              <p className="text-[11px] sm:text-sm text-slate-500 line-clamp-1 sm:line-clamp-none mt-0.5">
                Strengthen core concepts across Quantitative Aptitude, Reasoning, English, and General Awareness.
              </p>
            </div>
            <Link
              href="/pyqs/practice?mode=adaptive"
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white border border-indigo-200 transition-all text-xs font-bold shadow-2xs hover:shadow-indigo-500/20 hover:-translate-y-0.5 active:translate-y-0 shrink-0 pb-0.5"
            >
              <span>Adaptive Feed</span>
              <Zap className="w-3.5 h-3.5 fill-current" />
            </Link>
          </div>

          {/* Mobile View (< 768px / Horizontal Carousel) */}
          <div className="flex space-x-3 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-4 px-4 pb-2 md:hidden">
            {examSubjects.map((subj, idx) => (
              <div key={subj.id ? `${subj.id}-${idx}` : `${subj.slug || subj.name}-${idx}`} className="w-[80vw] max-w-[280px] shrink-0 snap-start">
                <MobileSubjectCard
                  subject={subj}
                  index={idx}
                  targetExamSlug=""
                  isPersonalizedMode={false}
                />
              </div>
            ))}
          </div>

          {/* Desktop / Tablet View (>= 768px) */}
          <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {examSubjects.map((subj, idx) => {
              const theme = getSubjectDrillTheme(subj.slug, subj.name, idx);
              const drillLabel = subj.name.toLowerCase().includes('computer')
                ? 'Drill Computer'
                : `Drill ${subj.name.split(' ')[0]}`;

              return (
                <div
                  key={subj.id ? `${subj.id}-${idx}` : `${subj.slug || subj.name}-${idx}`}
                  className={`clay-card p-6 rounded-2xl bg-white border border-slate-200/90 ${theme.cardBorderHover} transition-all duration-200 flex flex-col justify-between space-y-4 shadow-2xs group/card`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className={`w-10 h-10 rounded-xl ${theme.numberBadge} flex items-center justify-center font-black text-sm transition-transform duration-200 group-hover/card:scale-105`}>
                        {String(idx + 1).padStart(2, '0')}
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${theme.countBadge}`}>
                        {(subj.topicNames || []).length ? `${(subj.topicNames || []).length} Core Topics` : 'High-Yield Drill'}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 group-hover/card:text-slate-950 transition-colors">
                      {subj.name}
                    </h3>

                    <div className="space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Core Topics:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(subj.topicNames || []).slice(0, 3).map((t, tIdx) => (
                          <span
                            key={`${t}-${tIdx}`}
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border transition-all duration-150 ${theme.getTopicTagClass(tIdx)}`}
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/pyqs/practice?subject=${subj.slug || ''}`}
                    className={`w-full py-2.5 rounded-xl ${theme.button} font-bold text-xs text-center transition-all duration-200 flex items-center justify-center space-x-1.5 group`}
                  >
                    <span>{drillLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. SECTION 4: EXAM HUB & STUDY MATERIAL */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-6">
        <div className="p-4 sm:p-8 lg:p-10 rounded-2xl sm:rounded-3xl bg-gradient-to-tr from-slate-900 via-brand-950 to-slate-900 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-8">
          <div className="space-y-1.5 sm:space-y-3 max-w-2xl">
            <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-brand-500/20 text-brand-300 text-[11px] sm:text-xs font-bold uppercase tracking-wider">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>COMPETITIVE EXAM HUBS</span>
            </div>
            <h2 className="text-lg sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight">
              Competitive Examinations Hub
            </h2>
            <p className="text-[11px] sm:text-sm text-slate-300 leading-relaxed line-clamp-2 sm:line-clamp-none">
              Explore complete examination patterns, official notification details, tier/stage breakdown, previous year cutoffs, and recommended booklists.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/exams"
              className="w-full sm:w-auto min-h-[42px] px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-400 hover:to-pink-400 active:from-indigo-600 active:to-pink-600 text-white font-black text-xs sm:text-sm shadow-lg shadow-indigo-500/30 hover:shadow-purple-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all text-center flex items-center justify-center space-x-2"
            >
              <span>Explore All Exams</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/study-material"
              className="w-full sm:w-auto min-h-[42px] px-6 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 active:bg-amber-500/40 text-amber-300 border border-amber-400/40 hover:border-amber-300 font-bold text-xs sm:text-sm shadow-sm hover:shadow-amber-500/20 hover:-translate-y-0.5 active:translate-y-0 transition-all text-center flex items-center justify-center space-x-2 backdrop-blur-sm"
            >
              <BookMarked className="w-4 h-4 text-amber-300" />
              <span>Revision Notes</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. SECTION 5: DAILY CURRENT AFFAIRS */}
      <section className="bg-sky-50/40 border-y border-sky-100/60 py-6 sm:py-0 sm:bg-transparent sm:border-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3.5 sm:space-y-6">
          <div className="flex flex-row items-end justify-between gap-2">
            <div>
              <div className="flex items-center space-x-1.5 sm:space-x-2 text-sky-700 text-[10px] sm:text-xs font-bold uppercase tracking-wider mb-0.5 sm:mb-1">
                <Sparkles className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span>EXAM-ORIENTED CURRENT AFFAIRS</span>
              </div>
              <h2 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900 leading-tight">
                Daily Current Affairs & Analysis
              </h2>
              <p className="text-[11px] sm:text-sm text-slate-500 line-clamp-1 sm:line-clamp-none mt-0.5">
                Curated national, international, economic, and government scheme updates.
              </p>
            </div>
            <Link
              href="/current-affairs"
              className="inline-flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 transition-all text-xs font-bold shadow-2xs hover:shadow-sky-500/20 hover:-translate-y-0.5 active:translate-y-0 shrink-0 pb-0.5"
            >
              <span>View All</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Mobile View (< 768px / Horizontal Carousel) & Desktop */}
          {displayCurrentAffairs.length === 0 ? (
            <SectionComingSoon
              isEmbedded={true}
              title="Daily Current Affairs & Analysis"
              subtitle="Curated national, international, economic, and government scheme updates are being prepared."
              backUrl="/live-forms"
              backText="Explore Live Recruitment Forms"
            />
          ) : (
            <>
              <div className="flex space-x-3 overflow-x-auto snap-x snap-mandatory scrollbar-none -mx-4 px-4 pb-2 md:hidden">
                {displayCurrentAffairs.slice(0, 4).map((ca) => (
                  <div key={ca.id} className="w-[82vw] max-w-[280px] shrink-0 snap-start">
                    <MobileCurrentAffairsCard item={ca} />
                  </div>
                ))}
              </div>

              {/* Desktop / Tablet View (>= 768px) */}
              <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                {displayCurrentAffairs.slice(0, 3).map((ca) => (
                  <div
                    key={ca.id}
                    className="clay-card p-6 rounded-2xl bg-white border border-slate-200/90 hover:border-sky-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded">
                          {ca.category || 'National News'}
                        </span>
                        <span>{formatIndianDate(ca.published_date)}</span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                        {ca.title}
                      </h3>
                      <p className="text-xs text-slate-500 line-clamp-3 leading-relaxed">
                        {ca.summary || ca.content}
                      </p>
                    </div>

                    <Link
                      href={`/current-affairs/${ca.slug}`}
                      className="pt-2 text-xs text-sky-700 font-bold hover:underline inline-flex items-center space-x-1"
                    >
                      <span>Read Full Analysis</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* 7. SECTION 6: COMPACT LAST DATE REMINDER & COMMUNITY CTAS */}
      {displayLiveForms.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <LastDateReminder
            initialForms={displayLiveForms}
            limit={3}
            variant="homepage"
            title="Last Date Reminder"
            subtitle="Approaching application deadlines for active exams"
          />
        </section>
      )}

      {/* LIVE RESULT UPDATE (Positioned directly below Live Recruitment Forms) */}
      <LiveResultUpdate />

      {/* 8. ABOUT TAIYARIBOOK SECTION */}
      <section className="hidden md:block max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-5 sm:p-8 lg:p-12 rounded-3xl bg-gradient-to-tr from-slate-900 via-brand-950 to-slate-900 text-white shadow-xl space-y-6 sm:space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>About TaiyariBook</span>
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight">
                Designed for Serious Aspirants. Zero Clutter.
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
                We believe high-stakes government exam preparation should be authentic, ad-free, and backed by verified answer keys.
              </p>
            </div>

            <Link
              href="/about"
              className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600/30 to-purple-600/30 hover:from-brand-600/50 hover:to-purple-600/50 text-brand-200 border border-brand-400/40 text-xs sm:text-sm font-bold transition-all shadow-sm hover:shadow-brand-500/20 hover:-translate-y-0.5 active:translate-y-0 shrink-0"
            >
              <span>Read Our Full Story & Mission</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5 text-xs sm:text-sm">
            <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold">
                <FileText className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-white text-sm">100% Verified Shift PYQs</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Every previous year question is sourced directly from authentic government examination shifts and cross-verified against official final answer keys.
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
                <Clock className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-white text-sm">Authentic CBT Simulation</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Mirrors official TCS/SSC and IBPS testing engines with section timers, palette states, negative marking schemes, and question weightages.
              </p>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-white/5 border border-white/10 space-y-2">
              <div className="w-8 h-8 rounded-lg bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold">
                <FileCheck className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-white text-sm">Live Recruitment Alerts</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Real-time tracking of active central and state exam vacancies, eligibility criteria, and direct links to official recruitment portals.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 9. FAQs ACCORDION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4 sm:space-y-8 pt-2 sm:pt-4">
        <div className="text-center space-y-1 sm:space-y-2">
          <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] sm:text-xs font-bold uppercase">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Got Questions?</span>
          </div>
          <h2 className="text-lg sm:text-2xl lg:text-3xl font-black text-slate-900">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-2 sm:space-y-3">
          {faqs.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={idx}
                className="rounded-xl sm:rounded-2xl bg-white border border-slate-200/90 shadow-xs overflow-hidden transition-all"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-3.5 sm:p-5 text-left flex items-center justify-between gap-3 select-none hover:bg-slate-50/60 transition-colors"
                >
                  <h4 className="text-xs sm:text-base font-bold text-slate-900">{faq.q}</h4>
                  <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-600' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-3.5 pb-3.5 sm:px-5 sm:pb-5 pt-0.5 sm:pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 animate-in fade-in duration-150">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Target Exam Selection Modal */}
      <ExamSelectionModal
        isOpen={isExamModalOpen}
        onClose={() => setIsExamModalOpen(false)}
        intent={modalIntent}
        exams={exams}
      />
    </div>
  );
};

export default PublicMarketingHomepage;
