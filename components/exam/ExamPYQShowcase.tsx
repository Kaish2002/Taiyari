'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Zap,
  ArrowRight,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';
import { Question, PYQPaper } from '@/lib/types';
import { addSolutions } from '@/lib/practice/solutions';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

/**
 * Fetch published solved PYQ papers and sample interactive questions for an exam hub.
 */
export async function fetchExamHubPyqData(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  supabaseClient: any,
  examId: string
): Promise<{ questions: Question[]; papers: PYQPaper[] }> {
  const [questionsRes, papersRes] = await Promise.all([
    supabaseClient
      .from('questions')
      .select(`
        id,
        question_number,
        question_text,
        question_text_hi,
        question_image,
        difficulty,
        year,
        shift,
        section_id,
        exam_topic_id,
        section:exam_sections(id, name, slug),
        exam_topic:exam_topics(id, name, slug),
        subject:subjects(id, name, slug),
        options:question_options(id, option_key, option_text, option_text_hi, option_image)
      `)
      .eq('exam_id', examId)
      .eq('is_pyq', true)
      .eq('status', 'published')
      .order('year', { ascending: false })
      .order('question_number', { ascending: true })
      .limit(8),
    supabaseClient
      .from('pyq_papers')
      .select(
        'id, exam_id, title, slug, year, shift, tier, exam_date, pdf_storage_path, total_questions, duration_minutes, has_answer_key, download_count, created_at'
      )
      .eq('exam_id', examId)
      .eq('status', 'published')
      .eq('is_archived', false)
      .order('year', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(6),
  ]);

  return {
    questions: await addSolutions((questionsRes.data || []) as Question[]),
    papers: (papersRes.data || []) as PYQPaper[],
  };
}

interface ExamPYQShowcaseProps {
  sectionId: string;
  examSlug: string;
  examName: string;
  title: string;
  emptySubtitle: string;
  questions?: Question[];
  papers?: PYQPaper[];
}

export const ExamPYQShowcase: React.FC<ExamPYQShowcaseProps> = ({
  sectionId,
  examSlug,
  examName,
  title,
  emptySubtitle,
  questions = [],
  papers = [],
}) => {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});

  if (papers.length === 0 && questions.length === 0) {
    return (
      <section id={sectionId} className="scroll-mt-20">
        <SectionComingSoon
          isEmbedded={true}
          title={title}
          subtitle={emptySubtitle}
          backUrl={`/exams/${examSlug}`}
          backText={`Back to ${examName} Hub`}
        />
      </section>
    );
  }

  const handleSelectOption = (questionId: string, optionKey: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionKey }));
    setRevealedSolutions((prev) => ({ ...prev, [questionId]: true }));
  };

  return (
    <section id={sectionId} className="scroll-mt-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200/80 text-brand-700 text-xs font-bold uppercase tracking-wider">
            <FileText className="w-3.5 h-3.5 text-brand-600" />
            <span>Official PYQ Archive</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            Solve authentic {examName} shift papers and topic-tagged questions with verified explanations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href={`/exams/${examSlug}/pyq`}
            className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center space-x-1.5 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5 text-brand-600" />
            <span>All {examName} PYQs</span>
          </Link>
          <Link
            href={`/pyqs/practice?exam=${examSlug}`}
            className="px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-colors"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Topic Practice Drill</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Published Solved Papers */}
      {papers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {papers.map((paper) => (
            <Link
              key={paper.id}
              href={`/pyqs/${paper.slug}`}
              className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-md transition-all flex flex-col justify-between space-y-3 group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-extrabold uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                    {paper.tier || examName}
                  </span>
                  <span className="font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                    {paper.year}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2">
                  {paper.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {/* A paper can be a PDF alone, so a count of 0 is not shown */}
                  {paper.shift || 'Official Shift'}
                  {paper.total_questions ? ` • ${paper.total_questions} Questions` : ''}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-brand-600">
                <span className="flex items-center space-x-1">
                  {paper.has_answer_key && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  )}
                  <span>{paper.total_questions ? 'Solve Paper Online' : 'Open Paper'}</span>
                </span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Interactive Sample Questions */}
      {questions.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base sm:text-lg font-black text-slate-900">
              Try Live PYQs from {examName}
            </h3>
            <Link
              href={`/pyqs?exam=${examSlug}&tab=questions`}
              className="text-xs font-bold text-brand-600 hover:underline flex items-center space-x-1"
            >
              <span>Explore Interactive Question Bank</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {questions.slice(0, 4).map((q, idx) => {
              const isRevealed = !!revealedSolutions[q.id];
              const sectionName = (q as { section?: { name?: string } }).section?.name || q.subject?.name;
              const topicName = (q as { exam_topic?: { name?: string } }).exam_topic?.name;
              const sortedOptions = [...(q.options || [])].sort((a, b) =>
                (a.option_key || '').localeCompare(b.option_key || '')
              );

              return (
                <div
                  key={q.id}
                  className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3.5 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 font-black">
                          Q{q.question_number || idx + 1}
                        </span>
                        {sectionName && (
                          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-semibold">
                            {sectionName}
                          </span>
                        )}
                        {topicName && (
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                            {topicName}
                          </span>
                        )}
                      </div>
                      {q.year && (
                        <span className="text-slate-500 font-bold">{q.year}</span>
                      )}
                    </div>

                    <div className="text-sm font-medium text-slate-900 leading-relaxed space-y-2">
                      <MathRenderer text={q.question_text} />
                      {q.question_image && (
                        <img
                          src={q.question_image}
                          alt={`PYQ ${idx + 1} diagram`}
                          className="max-h-48 w-auto rounded-xl border border-slate-200 object-contain bg-white"
                        />
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2">
                      {sortedOptions.map((opt) => {
                        const isSelected = selectedAnswers[q.id] === opt.option_key;
                        const isCorrect = opt.option_key === q.correct_option;
                        const showCorrect = isRevealed && isCorrect;
                        const showWrong = isRevealed && isSelected && !isCorrect;

                        let btnStyle = 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800';
                        if (showCorrect) {
                          btnStyle = 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold';
                        } else if (showWrong) {
                          btnStyle = 'bg-rose-50 border-rose-300 text-rose-900 line-through';
                        }

                        return (
                          <button
                            key={opt.id || opt.option_key}
                            type="button"
                            onClick={() => handleSelectOption(q.id, opt.option_key)}
                            className={`p-2.5 rounded-xl border text-left text-xs flex items-start space-x-2 transition-all ${btnStyle}`}
                          >
                            <span className="w-5 h-5 rounded-md bg-white border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0">
                              {opt.option_key}
                            </span>
                            <span className="flex-1 space-y-1">
                              <MathRenderer text={opt.option_text} />
                              {opt.option_image && (
                                <img
                                  src={opt.option_image}
                                  alt={`Option ${opt.option_key}`}
                                  className="max-h-20 w-auto rounded-md border border-slate-200 object-contain bg-white"
                                />
                              )}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {isRevealed && (q.explanation || q.explanation_image_path) && (
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                      <span className="font-extrabold text-brand-700 uppercase tracking-wider block text-[10px]">
                        Verified Explanation
                      </span>
                      {q.explanation && (
                        <div className="text-slate-700 leading-relaxed">
                          <MathRenderer text={q.explanation} />
                        </div>
                      )}
                      {q.explanation_image_path && (
                        <img
                          src={q.explanation_image_path}
                          alt="Explanation diagram"
                          className="max-h-40 w-auto rounded-lg border border-slate-200 object-contain bg-white"
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export default ExamPYQShowcase;
