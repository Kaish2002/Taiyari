'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Zap, 
  HelpCircle, 
  Clock, 
  Flame, 
  Sparkles, 
  CheckCircle2, 
  Target, 
  ArrowRight,
  TrendingUp,
  Award,
  Lock,
  X
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { Exam, Question } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface QuickActionsProps {
  exam: Exam;
  pyqOfTheDay?: Question | null;
  onStartMock?: () => void;
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  exam,
  pyqOfTheDay,
  onStartMock
}) => {
  const { profile } = useAuth();
  const [activeModal, setActiveModal] = useState<'pyq_of_day' | 'weak_topics' | null>(null);

  const isNeet = exam.slug === 'neet' || exam.name.toLowerCase().includes('neet');
  const examTitle = isNeet ? 'NEET UG' : (exam.short_name || exam.name);

  return (
    <section id="quick-practice" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      <div className="space-y-1">
        <div className="text-xs font-extrabold uppercase tracking-wider text-amber-600 flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
          <span>High-Intensity Drills</span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Quick Practice & Daily Drills
        </h2>
        <p className="text-xs sm:text-sm text-slate-500">
          Reinforce daily revision habits with targeted mini-quizzes, full tests, and diagnostic review.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* 1. Today's Daily 10 Quiz */}
        <Link
          href="/current-affairs/quiz"
          className="p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group"
        >
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center font-black group-hover:scale-105 transition-transform shadow-2xs">
              <Zap className="w-5 h-5 fill-brand-500 text-brand-600" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-brand-700 bg-brand-50 px-2 py-0.5 rounded">
                Daily Booster
              </span>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-brand-600 transition-colors">
                Today&apos;s Quiz
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                10 mixed speed questions to test daily recall and alertness.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs font-bold text-brand-600">
            <span>Start 10Q Drill</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>

        {/* 2. Daily 10 Questions */}
        <Link
          href={`/pyqs/practice?exam=${exam.slug}`}
          className="p-5 rounded-3xl bg-white border border-slate-200/90 hover:border-purple-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group"
        >
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-black group-hover:scale-105 transition-transform shadow-2xs">
              <Flame className="w-5 h-5 fill-purple-500 text-purple-600" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
                Streak Practice
              </span>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-purple-600 transition-colors">
                Daily 10 Questions
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Curated high-yield questions to maintain your preparation streak.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs font-bold text-purple-600">
            <span>Practice Now</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </Link>

        {/* 3. NEET PYQ of the Day */}
        <button
          type="button"
          onClick={() => setActiveModal('pyq_of_day')}
          className="p-5 text-left rounded-3xl bg-white border border-slate-200/90 hover:border-emerald-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group select-none"
        >
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black group-hover:scale-105 transition-transform shadow-2xs">
              <Sparkles className="w-5 h-5 text-emerald-600" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                Challenge
              </span>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-emerald-600 transition-colors">
                {examTitle} PYQ of the Day
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                One authentic previous year concept question explained in detail.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs font-bold text-emerald-600">
            <span>View Question</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        {/* 4. Full Mock Test */}
        <button
          type="button"
          onClick={() => {
            const el = document.getElementById('mock-tests-preview');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
            if (onStartMock) onStartMock();
          }}
          className="p-5 text-left rounded-3xl bg-white border border-slate-200/90 hover:border-amber-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group select-none"
        >
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-black group-hover:scale-105 transition-transform shadow-2xs">
              <Clock className="w-5 h-5 fill-amber-500 text-amber-600" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-amber-800 bg-amber-50 px-2 py-0.5 rounded">
                Simulated CBT
              </span>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-amber-700 transition-colors">
                Full Mock Test
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Full-length test with official timer, negative marking & rank analytics.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs font-bold text-amber-700">
            <span>Explore Tests</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

        {/* 5. Weak Topic Practice */}
        <button
          type="button"
          onClick={() => setActiveModal('weak_topics')}
          className="p-5 text-left rounded-3xl bg-white border border-slate-200/90 hover:border-rose-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group select-none"
        >
          <div className="space-y-2.5">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-black group-hover:scale-105 transition-transform shadow-2xs">
              <Target className="w-5 h-5 text-rose-600" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-black uppercase text-rose-700 bg-rose-50 px-2 py-0.5 rounded">
                Personalized
              </span>
              <h3 className="text-sm font-black text-slate-900 group-hover:text-rose-600 transition-colors">
                Weak Topic Practice
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                AI diagnostic drill tailored to your lowest accuracy topics.
              </p>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between text-xs font-bold text-rose-600">
            <span>{profile ? 'Run Diagnostics' : 'Unlock with Sign In'}</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </button>

      </div>

      {/* Modal 1: PYQ of the Day */}
      {activeModal === 'pyq_of_day' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                <h3 className="text-base font-black text-slate-900">
                  {examTitle} PYQ of the Day
                </h3>
              </div>
              <button 
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {pyqOfTheDay ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    {pyqOfTheDay.subject?.name || exam.name} {pyqOfTheDay.topic?.name ? `• ${pyqOfTheDay.topic.name}` : ''}
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500 font-medium">
                    {examTitle} {pyqOfTheDay.year || 'Official'} {pyqOfTheDay.shift ? `(${pyqOfTheDay.shift})` : ''}
                  </span>
                </div>

                <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                  <MathRenderer content={pyqOfTheDay.question_text} />
                </div>

                {pyqOfTheDay.options && pyqOfTheDay.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                    {pyqOfTheDay.options.map((opt) => {
                      const isCorrect = opt.option_key === pyqOfTheDay.correct_option;
                      return (
                        <div
                          key={opt.option_key}
                          className={`p-2.5 rounded-xl border flex items-start justify-between ${
                            isCorrect
                              ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-900'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div className="flex items-start space-x-1.5 flex-1 mr-1">
                            <span className="font-black text-slate-500">{opt.option_key}.</span>
                            <MathRenderer content={opt.option_text} />
                          </div>
                          {isCorrect && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {pyqOfTheDay.explanation && (
                  <div className="p-3.5 rounded-2xl bg-slate-900 text-white text-xs space-y-1.5">
                    <span className="font-bold text-amber-400 block text-[11px] uppercase tracking-wider">
                      Verified Concept Derivation
                    </span>
                    <div className="text-slate-200 leading-relaxed text-[11px]">
                      <MathRenderer content={pyqOfTheDay.explanation} />
                    </div>
                  </div>
                )}
              </div>
            ) : isNeet ? (
              <div className="space-y-3">
                <div className="flex items-center space-x-2 text-xs">
                  <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                    Biology • Genetics
                  </span>
                  <span className="text-slate-400">•</span>
                  <span className="text-slate-500 font-medium">NEET UG Official</span>
                </div>

                <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                  Which of the following codons functions both as the initiation codon for translation and codes for Methionine in eukaryotes?
                </p>

                <div className="grid grid-cols-2 gap-2 pt-1 text-xs">
                  <div className="p-2.5 rounded-xl border border-emerald-500 bg-emerald-50 font-bold text-emerald-900 flex items-center justify-between">
                    <span>A. AUG</span>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  </div>
                  <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
                    <span>B. UAA</span>
                  </div>
                  <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
                    <span>C. UGA</span>
                  </div>
                  <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700">
                    <span>D. GUG</span>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-900 text-white text-xs space-y-1.5">
                  <span className="font-bold text-amber-400 block text-[11px] uppercase tracking-wider">
                    Verified Concept Derivation
                  </span>
                  <p className="text-slate-200 leading-relaxed text-[11px]">
                    <strong>AUG</strong> is the universal initiator codon that codes for Methionine in eukaryotes. UAA, UAG, and UGA are non-sense stop codons.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-2 text-center">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-2xs">
                  <Sparkles className="w-6 h-6 text-emerald-600" />
                </div>
                <div className="space-y-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                    {examTitle} Official Question Bank
                  </span>
                  <h4 className="text-base font-bold text-slate-900">
                    Practice {examTitle} Previous Year Questions
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                    Access authentic {exam.name} previous year questions with detailed step-by-step solutions and sectional analysis.
                  </p>
                </div>
              </div>
            )}

            <div className="pt-2 flex items-center justify-between">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>
              <Link
                href={`/pyqs/practice?exam=${exam.slug}`}
                onClick={() => setActiveModal(null)}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 inline-flex items-center space-x-1.5"
              >
                <span>Practice More PYQs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Weak Topic Practice */}
      {activeModal === 'weak_topics' && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <Target className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-black text-slate-900">
                  Weak Topic Practice Engine
                </h3>
              </div>
              <button 
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600">
              {profile ? (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-1">
                    <p className="font-bold">No test attempts logged yet</p>
                    <p className="text-[11px] text-amber-800">
                      Attempt at least one Full Mock Test or 15 PYQs to enable AI diagnostic weak area detection.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setActiveModal(null);
                      const el = document.getElementById('mock-tests-preview');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs"
                  >
                    Take a Baseline Mock Test
                  </button>
                </div>
              ) : (
                <div className="space-y-3 text-center py-2">
                  <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                    <Lock className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-900 text-sm">Account Required for Diagnostics</h4>
                    <p className="text-[11px] text-slate-500">
                      Sign in to unlock automated error profiling, accuracy roll-ups, and targeted topic drills.
                    </p>
                  </div>
                  <div className="pt-2 flex items-center justify-center gap-2">
                    <Link
                      href="/auth/login"
                      onClick={() => setActiveModal(null)}
                      className="px-4 py-2 rounded-xl bg-brand-600 text-white font-bold text-xs"
                    >
                      Sign In Free
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="pt-1 flex justify-end">
              <button
                onClick={() => setActiveModal(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </section>
  );
};

export default QuickActions;
