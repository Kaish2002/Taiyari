'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import { 
  FileText, 
  Filter, 
  ArrowRight, 
  CheckCircle2, 
  Sparkles, 
  RotateCcw, 
  HelpCircle, 
  ChevronRight,
  BookOpen,
  Zap
} from 'lucide-react';
import { Question, Subject, Topic } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

interface PYQSectionProps {
  examSlug: string;
  examName: string;
  questions: Question[];
  subjects: Subject[];
  topics?: Topic[];
  loading?: boolean;
}

export const PYQSection: React.FC<PYQSectionProps> = ({
  examSlug,
  examName,
  questions,
  subjects,
  topics = [],
  loading = false,
}) => {
  const isNeet = examSlug === 'neet' || examName.toLowerCase().includes('neet');

  // Filter States
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [expandedExplanationId, setExpandedExplanationId] = useState<string | null>(null);

  // Available Years for filter pills
  const availableYears = ['all', '2024', '2023', '2022', '2021', '2020'];

  // Filtered Subject Options
  const subjectTabs = useMemo(() => {
    const list = [{ slug: 'all', name: 'All Subjects' }];
    if (subjects && subjects.length > 0) {
      subjects.forEach((s) => {
        if (!list.some((item) => item.slug === s.slug)) {
          list.push({ slug: s.slug, name: s.name });
        }
      });
    } else if (isNeet) {
      list.push(
        { slug: 'physics', name: 'Physics' },
        { slug: 'chemistry', name: 'Chemistry' },
        { slug: 'biology', name: 'Biology' }
      );
    }
    return list;
  }, [subjects, isNeet]);

  // Dynamically filter chapters based on selected subject
  const availableTopics = useMemo(() => {
    if (selectedSubject === 'all') return topics;
    const currentSubj = subjects.find((s) => s.slug === selectedSubject);
    if (!currentSubj) return topics;
    return topics.filter((t) => t.subject_id === currentSubj.id);
  }, [topics, subjects, selectedSubject]);

  const handleSubjectChange = (slug: string) => {
    setSelectedSubject(slug);
    setSelectedTopic('all');
  };

  // Filter Questions locally
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchSubject = selectedSubject === 'all' || 
        q.subject?.slug === selectedSubject || 
        (q as any).section?.slug === selectedSubject;
      const matchYear = selectedYear === 'all' || String(q.year) === selectedYear;
      const matchDifficulty = selectedDifficulty === 'all' || q.difficulty === selectedDifficulty;
      const matchTopic = selectedTopic === 'all' || 
        q.topic_id === selectedTopic || 
        q.topic?.id === selectedTopic || 
        q.topic?.slug === selectedTopic ||
        (q as any).exam_topic_id === selectedTopic ||
        (q as any).exam_topic?.id === selectedTopic ||
        (q as any).exam_topic?.slug === selectedTopic;
      return matchSubject && matchYear && matchDifficulty && matchTopic;
    });
  }, [questions, selectedSubject, selectedYear, selectedDifficulty, selectedTopic]);

  const resetFilters = () => {
    setSelectedSubject('all');
    setSelectedYear('all');
    setSelectedDifficulty('all');
    setSelectedTopic('all');
  };

  const hasActiveFilters = selectedSubject !== 'all' || selectedYear !== 'all' || selectedDifficulty !== 'all' || selectedTopic !== 'all';

  // Build Interactive Practice URL
  const practiceUrl = `/pyqs/practice?${new URLSearchParams({
    exam: examSlug,
    ...(selectedSubject !== 'all' && { subject: selectedSubject }),
    ...(selectedYear !== 'all' && { year: selectedYear }),
    ...(selectedTopic !== 'all' && { topic: selectedTopic }),
  }).toString()}`;

  if (!loading && (!questions || questions.length === 0)) {
    return (
      <section id="pyq-experience" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <SectionComingSoon
          isEmbedded={true}
          title={`${isNeet ? 'NEET' : examName} Previous Year Questions`}
          subtitle={`Verified shift question papers with step-by-step explanations for ${examName} are currently being cataloged and uploaded.`}
          backUrl={`/exams/${examSlug}`}
          backText={`Back to ${examName} Hub`}
        />
      </section>
    );
  }

  return (
    <section id="pyq-experience" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      {/* Header & Launch Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-600 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5" />
            <span>Authentic Question Repository</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {isNeet ? 'NEET Previous Year Questions (PYQs)' : `${examName} PYQs`}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Practice real shift questions with verified step-by-step scientific explanations.
          </p>
        </div>

        <Link
          href={practiceUrl}
          className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 inline-flex items-center space-x-1.5 self-start md:self-auto transition-all"
        >
          <Zap className="w-4 h-4 fill-white" />
          <span>Launch Full PYQ Engine</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* FILTER CONTROL BAR */}
      <div className="clay-card p-5 sm:p-6 rounded-3xl bg-white border border-slate-200/90 space-y-4">
        
        {/* Subject Filter Tabs */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Filter by Subject
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-rose-600 hover:text-rose-700 font-bold flex items-center space-x-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none">
            {subjectTabs.map((tab) => {
              const isSelected = selectedSubject === tab.slug;
              return (
                <button
                  key={tab.slug}
                  onClick={() => handleSubjectChange(tab.slug)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all select-none ${
                    isSelected
                      ? 'bg-brand-600 text-white shadow-sm shadow-brand-500/20'
                      : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
                  }`}
                >
                  {tab.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Year Filter Pills, Chapter Dropdown & Difficulty Selector */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          
          {/* Year Pills */}
          <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
              Year:
            </span>
            {availableYears.map((yr) => {
              const isSelected = selectedYear === yr;
              return (
                <button
                  key={yr}
                  onClick={() => setSelectedYear(yr)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                  }`}
                >
                  {yr === 'all' ? 'All Years' : yr}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Chapter / Topic Filter Dropdown */}
            {availableTopics.length > 0 && (
              <div className="flex items-center space-x-1.5 shrink-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Chapter:
                </span>
                <select
                  value={selectedTopic}
                  onChange={(e) => setSelectedTopic(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 max-w-[180px] truncate"
                >
                  <option value="all">All Chapters</option>
                  {availableTopics.map((top) => (
                    <option key={top.id} value={top.id}>
                      {top.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Difficulty Filter */}
            <div className="flex items-center space-x-1.5 shrink-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Difficulty:
              </span>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="all">All Difficulties</option>
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </div>
          </div>

        </div>

      </div>

      {/* QUESTION PREVIEWS LIST */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-3xl bg-white border border-slate-200 animate-pulse space-y-4 h-48" />
          ))}
        </div>
      ) : filteredQuestions.length > 0 ? (
        <div className="space-y-4">
          {filteredQuestions.map((q, idx) => {
            const isExplanationOpen = expandedExplanationId === q.id;

            return (
              <div
                key={q.id}
                className="clay-card p-6 sm:p-7 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 transition-all duration-200 space-y-4"
              >
                {/* Top Meta Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="w-6 h-6 rounded-lg bg-brand-600 text-white font-black flex items-center justify-center text-[11px]">
                      Q{idx + 1}
                    </span>
                    <span className="font-extrabold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-md">
                      {q.subject?.name || 'Subject'}
                    </span>
                    {q.topic && (
                      <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded text-[11px] font-semibold">
                        {q.topic.name}
                      </span>
                    )}
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-500 font-medium">
                      {(isNeet ? 'NEET UG' : examName)} {q.year || 'Official'} {q.shift ? `(${q.shift})` : ''}
                    </span>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase ${
                      q.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                      q.difficulty === 'hard' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                      'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}>
                      {q.difficulty}
                    </span>
                    <span className="text-slate-400 font-bold">
                      +{q.marks ?? (isNeet ? 4.0 : 1.0)} / -{q.negative_marks ?? (isNeet ? 1.0 : 0.25)}
                    </span>
                  </div>
                </div>

                {/* Question Statement with KaTeX */}
                <div className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                  <MathRenderer content={q.question_text} />
                </div>

                {/* Options Pills Grid */}
                {q.options && q.options.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {q.options.map((opt) => (
                      <div
                        key={opt.option_key}
                        className={`p-3 rounded-xl border text-xs text-slate-700 flex items-start space-x-2.5 ${
                          isExplanationOpen && opt.option_key === q.correct_option
                            ? 'bg-emerald-50/80 border-emerald-400 text-emerald-950 font-bold shadow-2xs'
                            : 'bg-slate-50/80 border-slate-200'
                        }`}
                      >
                        <span className={`w-5 h-5 rounded-md font-bold text-[10px] flex items-center justify-center shrink-0 ${
                          isExplanationOpen && opt.option_key === q.correct_option
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white border border-slate-300 text-slate-700'
                        }`}>
                          {opt.option_key}
                        </span>
                        <div className="pt-0.5 flex-1">
                          <MathRenderer content={opt.option_text} />
                        </div>
                        {isExplanationOpen && opt.option_key === q.correct_option && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Step-by-Step Explanation Accordion */}
                {isExplanationOpen && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-slate-900 text-white space-y-2 text-xs sm:text-sm animate-in fade-in slide-in-from-top-1 duration-150">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <span className="text-[11px] font-extrabold uppercase text-amber-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Verified Step-by-Step Solution</span>
                      </span>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                        Correct Key: Option {q.correct_option}
                      </span>
                    </div>
                    <div className="pt-1 text-slate-200 font-normal leading-relaxed">
                      <MathRenderer content={q.explanation} />
                    </div>
                  </div>
                )}

                {/* Card Action Controls */}
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setExpandedExplanationId(isExplanationOpen ? null : q.id)}
                    className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1"
                  >
                    <span>{isExplanationOpen ? 'Hide Solution' : 'View Verified Solution'}</span>
                    <ChevronRight className={`w-3.5 h-3.5 transition-transform ${isExplanationOpen ? 'rotate-90' : ''}`} />
                  </button>

                  <Link
                    href={`/pyqs/practice?qid=${q.id}`}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-brand-600 hover:text-white text-slate-700 font-bold text-xs transition-colors inline-flex items-center space-x-1.5"
                  >
                    <span>Practice in Interactive Engine</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-3 max-w-md mx-auto p-6">
          <FileText className="w-12 h-12 text-slate-300 mx-auto" />
          <h4 className="text-base font-bold text-slate-800">
            No questions match your selected filters.
          </h4>
          <p className="text-xs text-slate-400">
            Try resetting your subject or year selection to view all authentic questions.
          </p>
          <button
            onClick={resetFilters}
            className="px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold"
          >
            Reset Filters
          </button>
        </div>
      )}

    </section>
  );
};

export default PYQSection;
