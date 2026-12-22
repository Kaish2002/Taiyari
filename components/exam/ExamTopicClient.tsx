'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ChevronRight, 
  ArrowRight, 
  Zap, 
  BookOpen, 
  Target, 
  Sparkles, 
  ArrowLeft, 
  CheckCircle2, 
  HelpCircle,
  Clock,
  Layers,
  FileText
} from 'lucide-react';
import { Exam, Subject, Topic, Question } from '@/lib/types';
import { fetchSolutions, withSolutions, type QuestionSolution } from '@/lib/practice/solutions';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { randomizeQuestionsOptions } from '@/lib/utils/randomizeOptions';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

interface Props {
  exam: Exam;
  subject: Subject;
  stageName?: string | null;
  topic: Topic;
  siblingTopics?: Topic[];
  questions: Question[];
}

export function ExamTopicClient({
  exam,
  subject,
  stageName,
  topic,
  siblingTopics = [],
  questions,
}: Props) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});

  const [solutions, setSolutions] = useState<Record<string, QuestionSolution>>({});
  const [failedId, setFailedId] = useState<string | null>(null);

  const displayQuestions = React.useMemo(() => {
    return withSolutions(randomizeQuestionsOptions(questions, `topic_${topic.id}`), solutions);
  }, [questions, topic.id, solutions]);

  const handleOptionSelect = async (qId: string, optKey: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optKey }));
    setFailedId(null);
    try {
      if (!solutions[qId]) {
        const loaded = await fetchSolutions([qId]);
        setSolutions((prev) => ({ ...prev, ...loaded }));
      }
      setRevealedSolutions((prev) => ({ ...prev, [qId]: true }));
    } catch {
      setFailedId(qId);
    }
  };

  const pyqCount = questions.filter((q) => q.is_pyq).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. HERO HEADER */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-12 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/exams" className="hover:text-slate-900 transition-colors">Exams</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href={`/exams/${exam.slug}`} className="hover:text-slate-900 transition-colors">{exam.name}</Link>
            {stageName && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="text-slate-600 font-medium">{stageName}</span>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href={`/exams/${exam.slug}/${subject.slug}`} className="hover:text-slate-900 transition-colors">{subject.name}</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">{topic.name}</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider">
                <Target className="w-3.5 h-3.5 text-emerald-600" />
                <span>{stageName ? `${stageName} • ` : ''}Chapter Drill Bank</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {topic.name} Questions & PYQs for {exam.name}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Practice chapter-wise authentic questions for {topic.name} in {exam.name} ({subject.name}). Solve step-by-step with verified official explanations and instant answer evaluation.
              </p>
            </div>

            <div className="flex items-center space-x-3 shrink-0">
              <Link
                href={`/exams/${exam.slug}/${subject.slug}`}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{subject.name} Hub</span>
              </Link>

              <Link
                href={`/pyqs/practice?exam=${exam.slug}&subject=${subject.slug}&topic=${topic.id}&mode=timed`}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all flex items-center space-x-1.5"
              >
                <Zap className="w-4 h-4" />
                <span>Start Timed Drill</span>
              </Link>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Total Questions</span>
              <span className="text-lg font-black text-slate-900">{questions.length > 0 ? `${questions.length} Qs` : 'Coming Soon'}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Official PYQs</span>
              <span className="text-lg font-black text-brand-600">{pyqCount > 0 ? `${pyqCount} Solved` : 'In Review'}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Target Exam</span>
              <span className="text-sm font-black text-slate-800 truncate block">{exam.name}</span>
            </div>
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
              <span className="text-[10px] font-extrabold uppercase text-slate-400 block">Subject Area</span>
              <span className="text-sm font-black text-slate-800 truncate block">{subject.name}</span>
            </div>
          </div>

          {/* Sibling Topics Navigation */}
          {siblingTopics.length > 1 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                More {subject.name} Topics:
              </span>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                {siblingTopics.map((sib) => {
                  const isCurrent = sib.id === topic.id;
                  return (
                    <Link
                      key={sib.id}
                      href={`/exams/${exam.slug}/${subject.slug}/${sib.slug}`}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                        isCurrent
                          ? 'bg-slate-900 text-white font-bold'
                          : 'bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700'
                      }`}
                    >
                      {sib.name}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      </section>

      {/* 2. QUESTIONS DRILL SECTION */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-slate-500">
            Showing {questions.length} Practice & Previous Year Questions
          </span>
          <Link
            href={`/pyqs/practice?exam=${exam.slug}&subject=${subject.slug}&topic=${topic.id}`}
            className="text-xs font-bold text-brand-600 hover:underline flex items-center space-x-1"
          >
            <span>Interactive CBT Practice Mode</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {questions.length === 0 ? (
          <SectionComingSoon
            isEmbedded={true}
            title={`${topic.name} Practice Drills`}
            subtitle={`Targeted chapter practice questions and official PYQs for ${topic.name} are currently being cataloged and verified by our academic team.`}
            backUrl={`/exams/${exam.slug}/${subject.slug}`}
            backText={`Back to ${subject.name} Chapters`}
          />
        ) : (
          <div className="space-y-5">
            {displayQuestions.map((q, idx) => {
              const isSolutionRevealed = !!revealedSolutions[q.id];

              return (
                <div
                  key={q.id}
                  className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-700 font-black flex items-center justify-center">
                        Q{idx + 1}
                      </span>
                      <span className="font-bold text-slate-700">
                        {exam.name} {q.year ? `• ${q.year}` : ''} {q.shift ? `(${q.shift})` : ''}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      {q.is_pyq && (
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                          Official PYQ
                        </span>
                      )}
                      <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full ${
                        q.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        q.difficulty === 'hard' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                        'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {q.difficulty || 'Medium'}
                      </span>
                    </div>
                  </div>

                  <div className="text-sm font-semibold text-slate-900 leading-relaxed">
                    <MathRenderer text={q.question_text} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    {q.options?.map((opt: any) => {
                      const canonicalKey = opt.canonical_key || opt.option_key;
                      const displayLabel = opt.display_label || opt.option_key;
                      const isSelected = selectedAnswers[q.id] === canonicalKey;
                      const isCorrect = canonicalKey === q.correct_option;
                      const showCorrect = isSolutionRevealed && isCorrect;
                      const showIncorrect = isSolutionRevealed && isSelected && !isCorrect;

                      let btnStyle = 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800';
                      if (showCorrect) {
                        btnStyle = 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold';
                      } else if (showIncorrect) {
                        btnStyle = 'bg-rose-50 border-rose-300 text-rose-900 line-through';
                      }

                      return (
                        <button
                          key={opt.id || canonicalKey}
                          onClick={() => handleOptionSelect(q.id, canonicalKey)}
                          className={`p-3 rounded-xl border text-left text-xs flex items-center space-x-2 transition-all ${btnStyle}`}
                        >
                          <span className="w-5 h-5 rounded-md bg-white/80 border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0">
                            {displayLabel}
                          </span>
                          <span className="flex-1"><MathRenderer text={opt.option_text} /></span>
                        </button>
                      );
                    })}
                  </div>

                  {failedId === q.id && (
                    <p role="alert" className="text-sm font-semibold text-rose-700">The answer could not be loaded. Check your internet and tap an option again.</p>
                  )}

                  {isSolutionRevealed && (
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1.5 animate-in fade-in duration-150">
                      <span className="font-extrabold text-brand-700 uppercase tracking-wider block">
                        Official Solution & Concept Breakdown:
                      </span>
                      <div className="text-slate-700 leading-relaxed">
                        <MathRenderer text={q.explanation?.trim() || 'Solution will be added soon.'} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* 3. RELATED PREPARATION ECOSYSTEM */}
        <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 text-white border border-slate-800 space-y-4">
          <div className="space-y-1">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
              Exam Drill Ecosystem
            </span>
            <h3 className="text-lg sm:text-xl font-black text-white">
              Continue Practicing for {exam.name}
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={`/exams/${exam.slug}/${subject.slug}`}
              className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-1.5"
            >
              <span>Explore All {subject.name} Chapters</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <Link
              href={`/exams/${exam.slug}/pyq`}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all flex items-center space-x-1.5"
            >
              <span>{exam.name} Solved PYQs</span>
            </Link>

            <Link
              href="/mock-tests"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all flex items-center space-x-1.5"
            >
              <span>Online Mock Tests</span>
            </Link>
          </div>
        </div>

      </main>

    </div>
  );
}

export default ExamTopicClient;
