'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Download, 
  Eye, 
  ChevronRight, 
  ArrowRight, 
  CheckCircle2, 
  Calendar, 
  BookOpen, 
  Clock, 
  Zap, 
  ArrowLeft,
  HelpCircle,
  Layers,
  Sparkles
} from 'lucide-react';
import { Exam, PYQPaper, Question, Subject } from '@/lib/types';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

interface TaxonomySectionRef {
  id: string;
  name: string;
  slug: string;
}

interface Props {
  exam: Exam;
  papers: PYQPaper[];
  questions?: Question[];
  years: number[];
  subjects?: Array<Subject | TaxonomySectionRef>;
  currentYear?: number;
}

export function ExamPYQClient({ exam, papers, questions = [], years, subjects = [], currentYear }: Props) {
  const [selectedYear] = useState<string>(currentYear ? currentYear.toString() : 'all');
  const [selectedSection, setSelectedSection] = useState<string>('all');
  const [previewPaper, setPreviewPaper] = useState<PYQPaper | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [revealedSolutions, setRevealedSolutions] = useState<Record<string, boolean>>({});
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});

  const filteredPapers = papers.filter((p) => {
    if (selectedYear !== 'all' && p.year.toString() !== selectedYear) return false;
    return true;
  });

  const filteredQuestions = questions.filter((q) => {
    if (selectedYear !== 'all' && q.year && q.year.toString() !== selectedYear) return false;
    if (selectedSection !== 'all') {
      const qSectionId = q.section_id || (q as { section?: { id?: string } }).section?.id;
      if (qSectionId !== selectedSection && q.subject_id !== selectedSection) return false;
    }
    return true;
  });

  const handleOpenPreview = (paper: PYQPaper) => {
    setPreviewPaper(paper);
    setIsViewerOpen(true);
  };

  const handleOptionSelect = (qId: string, optKey: string) => {
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optKey }));
    setRevealedSolutions((prev) => ({ ...prev, [qId]: true }));
  };

  const totalContentItems = filteredPapers.length + filteredQuestions.length;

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
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">
              {currentYear ? `${currentYear} Solved PYQs` : 'Previous Year Papers'}
            </span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold uppercase tracking-wider">
                <FileText className="w-3.5 h-3.5 text-brand-600" />
                <span>Verified Shift Archive</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
                {exam.name} {currentYear ? `${currentYear} ` : ''}Previous Year Questions & Papers
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Practice verified official shift questions from {exam.name} {currentYear ? `(${currentYear})` : ''} with official answer keys, step-by-step verified explanations, and chapter-wise breakdowns.
              </p>
            </div>

            <div className="flex items-center space-x-3 shrink-0">
              <Link
                href={`/exams/${exam.slug}`}
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center space-x-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{exam.name} Hub</span>
              </Link>

              <Link
                href={`/pyqs/practice?exam=${exam.slug}`}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-500/20 transition-all flex items-center space-x-1.5"
              >
                <Zap className="w-4 h-4" />
                <span>Interactive Drill Mode</span>
              </Link>
            </div>
          </div>

          {/* Year Navigation */}
          {years.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Filter by Exam Year:
              </span>
              <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                <Link
                  href={`/exams/${exam.slug}/pyq`}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    !currentYear
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  All Years Archive
                </Link>
                {years.map((yr) => (
                  <Link
                    key={yr}
                    href={`/exams/${exam.slug}/pyq/${yr}`}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1 ${
                      currentYear === yr
                        ? 'bg-brand-600 text-white shadow-xs'
                        : 'bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700'
                    }`}
                  >
                    <span>{yr} PYQs</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Section / Subject Filter Pills */}
          {subjects.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider mr-1">
                Filter Sections:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSection('all')}
                className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                  selectedSection === 'all'
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                }`}
              >
                All Sections
              </button>
              {subjects.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setSelectedSection(sub.id)}
                  className={`px-3 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                    selectedSection === sub.id
                      ? 'bg-brand-600 text-white border-brand-600'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                  }`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}

        </div>
      </section>

      {/* 2. MAIN CONTENT AREA */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-10">
        
        {papers.length === 0 && questions.length === 0 ? (
          <SectionComingSoon
            isEmbedded={true}
            title={`${exam.name} ${currentYear ? currentYear + ' ' : ''}Previous Year Questions`}
            subtitle={`Comprehensive solved previous year question papers and shift-wise drills for ${exam.name} are currently being cataloged and verified by our academic team.`}
            backUrl={`/exams/${exam.slug}`}
            backText={`Back to ${exam.name} Hub`}
          />
        ) : (
          <div className="space-y-10">

            {/* Section A: Solved Question Papers */}
            {filteredPapers.length > 0 && (
              <div className="space-y-4">
                <div className="space-y-0.5">
                  <h2 className="text-xl font-black text-slate-900 tracking-tight">
                    Official Solved Question Papers ({filteredPapers.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Solve complete shift papers online or preview attached official PDFs.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredPapers.map((paper) => {
                    const hasPdf = Boolean(paper.pdf_storage_path);
                    return (
                      <div
                        key={paper.id}
                        className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all flex flex-col justify-between space-y-4 group"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 border border-brand-200">
                              {exam.name}
                            </span>
                            <span className="text-xs font-black text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md">
                              {paper.year}
                            </span>
                          </div>

                          <div>
                            <Link href={`/pyqs/${paper.slug}`}>
                              <h3 className="text-base font-bold text-slate-900 group-hover:text-brand-600 transition-colors leading-snug">
                                {paper.title}
                              </h3>
                            </Link>
                            <p className="text-xs text-slate-500 mt-1">
                              {paper.tier || 'Full Paper'} • {paper.shift || 'Official Exam Shift'}
                            </p>
                          </div>

                          <div className="space-y-1.5 pt-1 text-xs">
                            {paper.has_answer_key && (
                              <div className="flex items-center space-x-1.5 text-indigo-700 font-semibold text-[11px]">
                                <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span>Official Answer Key Available</span>
                              </div>
                            )}
                            <div className="text-[11px] text-slate-400">
                              {paper.total_questions ? `${paper.total_questions} Questions` : 'Official Length'} • {paper.duration_minutes ? `${paper.duration_minutes} Mins` : '60 Mins'}
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center space-x-2">
                          <Link
                            href={`/pyqs/${paper.slug}`}
                            className="flex-1 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-xs transition-all"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>Solve Online</span>
                          </Link>

                          {hasPdf && (
                            <>
                              <button
                                onClick={() => handleOpenPreview(paper)}
                                className="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1 transition-colors"
                                title="Preview PDF"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>

                              <a
                                href={`/api/pyq/download/${paper.id}`}
                                className="py-2.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center space-x-1 transition-colors"
                                title="Download Official PDF"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            
            {/* Section B: Solved Questions from Official Shifts */}
            {filteredQuestions.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h2 className="text-xl font-black text-slate-900 tracking-tight">
                      Official Shift Solved Questions ({filteredQuestions.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Step-by-step verified explanations with instant answer checking.
                    </p>
                  </div>
                </div>

                <div className="space-y-5 max-w-4xl">
                  {filteredQuestions.map((q, idx) => {
                    const isSolutionRevealed = !!revealedSolutions[q.id];
                    const sectionName = (q as { section?: { name?: string } }).section?.name;
                    const topicName = (q as { exam_topic?: { name?: string } }).exam_topic?.name;

                    return (
                      <div
                        key={q.id}
                        className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-brand-50 text-brand-700 font-black flex items-center justify-center">
                              Q{idx + 1}
                            </span>
                            <span className="font-bold text-slate-700">
                              {exam.name} • {q.year} {q.shift ? `(${q.shift})` : ''}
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
                          <span className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                            q.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                            q.difficulty === 'hard' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                            'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {q.difficulty || 'Medium'}
                          </span>
                        </div>

                        <div className="text-sm font-semibold text-slate-900 leading-relaxed space-y-3">
                          <MathRenderer text={q.question_text} />
                          {q.question_image && (
                            <img
                              src={q.question_image}
                              alt={`Question ${idx + 1} diagram`}
                              className="max-h-64 w-auto rounded-xl border border-slate-200 object-contain bg-white"
                            />
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                          {q.options?.map((opt) => {
                            const isSelected = selectedAnswers[q.id] === (opt.id || opt.option_key);
                            const isCorrect = opt.option_key === q.correct_option;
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
                                key={opt.id || opt.option_key}
                                onClick={() => handleOptionSelect(q.id, opt.id || opt.option_key)}
                                className={`p-3 rounded-xl border text-left text-xs flex items-start space-x-2 transition-all ${btnStyle}`}
                              >
                                <span className="w-5 h-5 rounded-md bg-white/80 border border-slate-200 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                                  {opt.option_key}
                                </span>
                                <span className="flex-1 space-y-1.5">
                                  <MathRenderer text={opt.option_text} />
                                  {opt.option_image && (
                                    <img
                                      src={opt.option_image}
                                      alt={`Option ${opt.option_key}`}
                                      className="max-h-24 w-auto rounded-lg border border-slate-200 object-contain bg-white"
                                    />
                                  )}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {isSolutionRevealed && (
                          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-2 animate-in fade-in duration-150">
                            <span className="font-extrabold text-brand-700 uppercase tracking-wider block">
                              Official Solution & Concept Breakdown:
                            </span>
                            <div className="text-slate-700 leading-relaxed">
                              <MathRenderer text={q.explanation?.trim() || 'Solution will be added soon.'} />
                            </div>
                            {q.explanation_image_path && (
                              <img
                                src={q.explanation_image_path}
                                alt={`Question ${idx + 1} explanation`}
                                className="max-h-56 w-auto rounded-xl border border-slate-200 object-contain bg-white"
                              />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : selectedSection !== 'all' ? (
              <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-3">
                <p className="text-sm font-bold text-slate-800">No published PYQs found in this section yet.</p>
                <button
                  type="button"
                  onClick={() => setSelectedSection('all')}
                  className="px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
                >
                  Show All Sections
                </button>
              </div>
            ) : null}

          </div>
        )}

      </main>

      <PDFViewerModal
        paper={previewPaper}
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
      />

    </div>
  );
}

export default ExamPYQClient;
