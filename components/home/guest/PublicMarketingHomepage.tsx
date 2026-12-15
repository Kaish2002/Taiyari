'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronRight,
  ChevronDown,
  FileCheck,
  Newspaper,
  Target,
  LineChart,
  ShieldCheck,
  MonitorCheck,
  Youtube,
  Instagram,
} from 'lucide-react';
import { Exam, MockTest, Question, CurrentAffairsItem, LiveForm } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { ExamSelectionModal, ExamActionIntent } from '@/components/exam/ExamSelectionModal';
import { FeatureShowcase } from '@/components/home/guest/FeatureShowcase';
import { SarkariUpdates } from '@/components/home/guest/SarkariUpdates';
import { getSubjectDrillTheme } from '@/components/home/subjectDrillTheme';
import { ExamCategoryExplorer } from '@/components/home/guest/ExamCategoryExplorer';
import { useAuth } from '@/lib/context/AuthContext';

interface PublicMarketingHomepageProps {
  displayPYQs: Question[];
  displayMocks: MockTest[];
  examSubjects: { id?: string; name: string; slug?: string; topicNames: string[] }[];
  displayLiveForms: LiveForm[];
  displayCurrentAffairs: CurrentAffairsItem[];
  exams: Exam[];
  /** Optional slot rendered after the exam explorer (e.g. CMS-managed featured carousel). */
  featuredSlot?: React.ReactNode;
}

const YOUTUBE_URL = 'https://www.youtube.com/@Taiyaribookofficial';
const INSTAGRAM_URL = 'https://www.instagram.com/taiyaribook';

/* ---------- Small shared building blocks ---------- */

function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  id,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold text-brand-600">{eyebrow}</p>
        <h2 id={id} className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          {title}
        </h2>
        {description && <p className="mt-1 text-sm sm:text-base text-slate-500">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ---------- Main component ---------- */

export const PublicMarketingHomepage: React.FC<PublicMarketingHomepageProps> = ({
  displayPYQs,
  displayMocks,
  examSubjects,
  displayLiveForms,
  displayCurrentAffairs,
  exams,
  featuredSlot,
}) => {
  const { openAuthModal } = useAuth();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [isExamModalOpen, setIsExamModalOpen] = useState<boolean>(false);
  const [modalIntent, setModalIntent] = useState<ExamActionIntent>('practice');

  const openExamSelector = (intent: ExamActionIntent) => {
    setModalIntent(intent);
    setIsExamModalOpen(true);
  };

  const hasPYQs = displayPYQs.length > 0;
  const hasMocks = displayMocks.length > 0;
  const hasCA = displayCurrentAffairs.length > 0;

  // Practice preview tabs: only show content types that actually have items
  const practiceTabs = useMemo(
    () =>
      [
        hasPYQs && { id: 'pyqs', label: 'Previous year questions', icon: FileText },
        hasMocks && { id: 'mocks', label: 'Mock tests', icon: Clock },
        hasCA && { id: 'ca', label: 'Current affairs', icon: Newspaper },
      ].filter(Boolean) as { id: string; label: string; icon: React.ElementType }[],
    [hasPYQs, hasMocks, hasCA]
  );
  const [practiceTab, setPracticeTab] = useState<string | null>(null);
  const activePracticeTab = practiceTab && practiceTabs.some((t) => t.id === practiceTab) ? practiceTab : practiceTabs[0]?.id;

  const steps = [
    {
      title: 'Choose your exam',
      description: 'Pick from SSC, Banking, Railways, UPSC, NEET, CUET and more. Everything filters to your syllabus.',
      icon: Target,
    },
    {
      title: 'Practise like the real thing',
      description: 'Solve PYQs and take full mocks in the same CBT interface you will see on exam day.',
      icon: MonitorCheck,
    },
    {
      title: 'Track progress and deadlines',
      description: 'See accuracy and weak topics, and get reminded before your application window closes.',
      icon: LineChart,
    },
  ];

  const faqs = [
    {
      q: 'Is TaiyariBook free to use?',
      a: 'Yes. Core mock tests, PYQ practice sets, live form notifications, daily current affairs and study materials are free for all registered aspirants.',
    },
    {
      q: 'How realistic are the mock tests?',
      a: 'The test engine follows the official CBT interfaces used by SSC, TCS, NTA and IBPS, with section timers, palette states, negative marking and question weightage.',
    },
    {
      q: 'Are the PYQs verified with official answer keys?',
      a: 'Every PYQ is sourced from official shift papers and cross-checked against the final official answer key, with a step-by-step solution.',
    },
    {
      q: 'How does the live forms tracker help me?',
      a: 'It lists currently open central and state government applications with eligibility, vacancy counts, fees, a deadline countdown and a verified link to the official portal.',
    },
    {
      q: 'How does personalisation work?',
      a: 'Sign in and choose your target exam. Your dashboard, drills, mock series and question feed then filter to that exam automatically.',
    },
  ];

  return (
    <div className="space-y-14 sm:space-y-20 lg:space-y-24">
      {/* 1. GOAL-FIRST EXAM EXPLORER */}
      <ExamCategoryExplorer exams={exams} onBrowseAllExams={() => openExamSelector('practice')} />

      {featuredSlot}

      {/* 2. PILLAR FEATURES */}
      <FeatureShowcase onPractice={openExamSelector} />

      {/* 3. SARKARI UPDATES: forms closing soon + results */}
      <SarkariUpdates liveForms={displayLiveForms} />

      {/* 4. PRACTICE PREVIEW (only real content; hidden when catalog is empty) */}
      {practiceTabs.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="practice-heading">
          <SectionHeading id="practice-heading" eyebrow="Try it now" title="Start practising in one click" />
          <div className="flex gap-2 overflow-x-auto scrollbar-none mb-5" role="tablist">
            {practiceTabs.map((t) => {
              const Icon = t.icon;
              const isActive = t.id === activePracticeTab;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setPracticeTab(t.id)}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    isActive ? 'bg-brand-600 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" /> {t.label}
                </button>
              );
            })}
          </div>

          {activePracticeTab === 'pyqs' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {displayPYQs.map((q) => (
                <Link
                  key={q.id}
                  href={`/pyqs/practice?qid=${q.id}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 hover:border-brand-300 hover:shadow-lg transition-all"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span className="truncate rounded-md bg-brand-50 px-2 py-0.5 text-brand-700">
                      {q.exam?.name || exams.find((e) => e.id === q.exam_id)?.name || 'PYQ'}
                    </span>
                    <span className="shrink-0 text-slate-400">{q.year ? `${q.year} ${q.shift || ''}` : 'Official'}</span>
                  </div>
                  <div className="mt-3 flex-1 text-sm font-medium text-slate-800 line-clamp-4">
                    <MathRenderer text={q.question_text} />
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                    Solve <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
          )}

          {activePracticeTab === 'mocks' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {displayMocks.map((m) => (
                <Link
                  key={m.id}
                  href={`/mock-tests/${m.id}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 hover:border-amber-300 hover:shadow-lg transition-all"
                >
                  <span className="self-start rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                    {m.exam?.name || 'Mock test'}
                  </span>
                  <h3 className="mt-3 font-semibold text-slate-900 line-clamp-2">{m.title}</h3>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {m.duration_minutes} min</span>
                    <span>{m.total_marks} marks</span>
                    {m.default_negative_marks ? <span>−{m.default_negative_marks} negative</span> : null}
                  </div>
                  <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-amber-700">
                    Start test <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </Link>
              ))}
            </div>
          )}

          {activePracticeTab === 'ca' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayCurrentAffairs.slice(0, 6).map((ca) => (
                <Link
                  key={ca.id}
                  href={`/current-affairs/${ca.slug}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-sky-300 hover:shadow-lg transition-all"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-sky-700">{ca.category}</span>
                    <span className="text-slate-400">{formatIndianDate(ca.published_date)}</span>
                  </div>
                  <h3 className="mt-3 font-semibold text-slate-900 line-clamp-2 group-hover:text-sky-700">{ca.title}</h3>
                  {ca.summary && <p className="mt-1 text-sm text-slate-500 line-clamp-2">{ca.summary}</p>}
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. SUBJECT DRILLS */}
      {examSubjects.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="subjects-heading">
          <SectionHeading
            id="subjects-heading"
            eyebrow="Subject-wise practice"
            title="Strengthen every section"
            description="Quant, Reasoning, English and General Awareness, broken into the topics that actually get asked."
            action={
              <Link href="/pyqs/practice?mode=subject" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700">
                All subjects <ChevronRight className="h-4 w-4" />
              </Link>
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {examSubjects.slice(0, 4).map((subject, idx) => {
              const theme = getSubjectDrillTheme(subject.slug, subject.name, idx);
              return (
                <Link
                  key={subject.slug || subject.name}
                  href={`/pyqs/practice?mode=subject&subject=${encodeURIComponent(subject.slug || subject.name)}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-brand-300 hover:shadow-lg transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-extrabold text-slate-300">{String(idx + 1).padStart(2, '0')}</span>
                    <span className="text-xs font-medium text-slate-400">{subject.topicNames.length} topics</span>
                  </div>
                  <h3 className="mt-2 font-display text-lg font-bold text-slate-900 group-hover:text-brand-700">{subject.name}</h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {subject.topicNames.slice(0, 3).map((t, tIdx) => (
                      <span key={t} className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${theme.getTopicTagClass(tIdx)}`}>
                        {t}
                      </span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* 7. HOW IT WORKS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="how-heading">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <p className="text-sm font-semibold text-brand-600">How it works</p>
          <h2 id="how-heading" className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            From first PYQ to final selection
          </h2>
        </div>
        <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
          {steps.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.title} className="relative rounded-2xl border border-slate-200 bg-white p-6">
                <span className="absolute -top-3 left-6 rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  Step {i + 1}
                </span>
                <Icon className="h-7 w-7 text-brand-600" aria-hidden="true" />
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{s.description}</p>
              </li>
            );
          })}
        </ol>
      </section>

      {/* 8. WHY TAIYARIBOOK + COMMUNITY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-slate-900 px-6 py-10 sm:px-10 sm:py-14 text-white">
          <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-brand-600/30 blur-3xl" />
          <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <p className="text-sm font-semibold text-saffron-300">Why aspirants choose TaiyariBook</p>
              <h2 className="mt-1 font-display text-2xl sm:text-4xl font-extrabold tracking-tight">
                Built for serious aspirants. No clutter, no noise.
              </h2>
              <p className="mt-3 text-slate-300 leading-relaxed max-w-lg">
                Exam prep should be authentic and focused. Every question is verified, every mock mirrors the real
                interface, and every form links to the official portal.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={YOUTUBE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-100"
                >
                  <Youtube className="h-4 w-4 text-red-600" /> Watch on YouTube
                </a>
                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <Instagram className="h-4 w-4" /> Follow on Instagram
                </a>
                <Link href="/about" className="inline-flex items-center gap-1 px-2 py-2.5 text-sm font-semibold text-slate-300 hover:text-white">
                  Our story <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { icon: ShieldCheck, title: 'Verified PYQs', text: 'Cross-checked with final official answer keys.' },
                { icon: MonitorCheck, title: 'Real CBT feel', text: 'TCS and IBPS style timers, palette and marking.' },
                { icon: FileCheck, title: 'Official links only', text: 'Every live form points to the real portal.' },
                { icon: Sparkles, title: 'Ad-free focus', text: 'A clean space for long study sessions.' },
              ].map(({ icon: Icon, title, text }) => (
                <li key={title} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <Icon className="h-5 w-5 text-saffron-300" aria-hidden="true" />
                  <h3 className="mt-3 font-semibold">{title}</h3>
                  <p className="mt-1 text-sm text-slate-400">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 9. FAQ */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" aria-labelledby="faq-heading">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div>
            <p className="text-sm font-semibold text-brand-600">FAQ</p>
            <h2 id="faq-heading" className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Questions aspirants ask us
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              Still unsure?{' '}
              <Link href="/support" className="font-semibold text-brand-700 hover:underline">
                Contact support
              </Link>
              .
            </p>
          </div>
          <div className="lg:col-span-2 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-semibold text-slate-900">{faq.q}</span>
                    <ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && <p className="px-5 pb-5 -mt-1 text-sm leading-relaxed text-slate-600">{faq.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 10. FINAL CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-brand-600 to-indigo-500 px-6 py-8 sm:px-10 sm:py-10 text-white">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight">Your exam date won&apos;t wait. Start today.</h2>
            <p className="mt-1 text-brand-100">Free account. Pick your exam and get your first practice set in under a minute.</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openAuthModal({ title: 'Start preparing for free' })}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-saffron-400 px-6 py-3.5 font-bold text-slate-950 hover:bg-saffron-300 transition-colors"
            >
              Create free account <ArrowRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => openExamSelector('practice')}
              className="inline-flex items-center justify-center rounded-xl border border-white/30 px-6 py-3.5 font-semibold text-white hover:bg-white/10 transition-colors"
            >
              Browse exams
            </button>
          </div>
        </div>
      </section>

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
