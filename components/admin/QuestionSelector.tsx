'use client';

import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Plus, 
  Check, 
  Sparkles, 
  X, 
  Filter, 
  CheckCircle2, 
  RotateCcw,
  Zap,
  HelpCircle
} from 'lucide-react';
import { Question, Subject, Topic, Exam } from '@/lib/types';
import { MathRenderer } from '@/components/ui/MathRenderer';

interface QuestionSelectorProps {
  isOpen: boolean;
  onClose: () => void;
  allQuestions: Question[];
  selectedQuestionIds: string[];
  onToggleQuestion: (question: Question) => void;
  onBulkAddQuestions: (questions: Question[]) => void;
  subjects: Subject[];
  topics: Topic[];
  exams: Exam[];
  defaultSubjectId?: string;
  defaultTopicId?: string;
  defaultExamId?: string;
  defaultSectionId?: string | null;
  defaultExamTopicId?: string | null;
  sectionId?: string | null;
  examTopicId?: string | null;
  title?: string;
  subtitle?: string;
  targetCount?: number;
}

export const QuestionSelector: React.FC<QuestionSelectorProps> = ({
  isOpen,
  onClose,
  allQuestions,
  selectedQuestionIds,
  onToggleQuestion,
  onBulkAddQuestions,
  subjects,
  topics,
  exams,
  defaultSubjectId,
  defaultTopicId,
  defaultExamId,
  defaultSectionId,
  defaultExamTopicId,
  sectionId: propSectionId,
  examTopicId: propExamTopicId,
  title = 'Pick Questions from Bank',
  subtitle = 'Select individual questions or use Auto-Select to quickly populate your test.',
  targetCount,
}) => {
  const sectionId = defaultSectionId || propSectionId;
  const examTopicId = defaultExamTopicId || propExamTopicId;
  const defaultScope: 'topic' | 'section' | 'exam' = examTopicId
    ? 'topic'
    : sectionId
    ? 'section'
    : 'exam';

  const [scopeMode, setScopeMode] = useState<'topic' | 'section' | 'exam'>(defaultScope);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSubject, setFilterSubject] = useState(defaultSubjectId || 'all');
  const [filterTopic, setFilterTopic] = useState(defaultTopicId || 'all');
  const [filterExam, setFilterExam] = useState(defaultExamId || 'all');
  const [filterDifficulty, setFilterDifficulty] = useState('all');
  const [filterPyq, setFilterPyq] = useState<'all' | 'pyq' | 'practice'>('all');

  // Auto-Select Form State
  const [autoSelectCount, setAutoSelectCount] = useState(targetCount || 10);
  const [isAutoSelecting, setIsAutoSelecting] = useState(false);

  const selectedSet = useMemo(() => new Set(selectedQuestionIds), [selectedQuestionIds]);

  const examPoolCount = useMemo(() => {
    if (!defaultExamId) return allQuestions.length;
    return allQuestions.filter((q) => q.exam_id === defaultExamId).length;
  }, [allQuestions, defaultExamId]);

  const sectionPoolCount = useMemo(() => {
    if (!sectionId) return examPoolCount;
    return allQuestions.filter(
      (q) =>
        (!defaultExamId || q.exam_id === defaultExamId) &&
        (q.section_id === sectionId || (defaultSubjectId && q.subject_id === defaultSubjectId))
    ).length;
  }, [allQuestions, defaultExamId, sectionId, defaultSubjectId, examPoolCount]);

  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      // Scoped Exam check
      const matchExam =
        defaultExamId ? q.exam_id === defaultExamId :
        filterExam === 'all' || q.exam_id === filterExam;

      // Scoped Subject / Section check (respects scopeMode toggle)
      const enforceSection = scopeMode === 'topic' || scopeMode === 'section';
      const matchSubject =
        enforceSection && sectionId
          ? (q.section_id === sectionId || (defaultSubjectId && q.subject_id === defaultSubjectId))
          : filterSubject === 'all' || q.subject_id === filterSubject || q.section_id === filterSubject;

      // Scoped Topic check (respects scopeMode toggle)
      const enforceTopic = scopeMode === 'topic';
      const matchTopic =
        enforceTopic && examTopicId
          ? (q.exam_topic_id === examTopicId || (defaultTopicId && q.topic_id === defaultTopicId))
          : filterTopic === 'all' || q.topic_id === filterTopic || q.exam_topic_id === filterTopic;

      const matchDiff = filterDifficulty === 'all' || q.difficulty === filterDifficulty;

      const matchPyq =
        filterPyq === 'all'
          ? true
          : filterPyq === 'pyq'
          ? q.is_pyq === true || q.origin_type === 'pyq'
          : q.is_pyq === false && q.origin_type !== 'pyq';

      const matchSearch =
        searchQuery === '' ||
        q.question_text?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        q.explanation?.toLowerCase().includes(searchQuery.toLowerCase());

      return matchExam && matchSubject && matchTopic && matchDiff && matchPyq && matchSearch;
    });
  }, [allQuestions, defaultExamId, sectionId, examTopicId, defaultSubjectId, defaultTopicId, scopeMode, filterExam, filterSubject, filterTopic, filterDifficulty, filterPyq, searchQuery]);

  // Quick Selection Helpers
  const handleSelectRandom = (count: number) => {
    setIsAutoSelecting(true);
    const candidates = filteredQuestions.filter((q) => !selectedSet.has(q.id));
    // Fisher-Yates shuffle
    const shuffled = [...candidates];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const chosen = shuffled.slice(0, Math.min(count, shuffled.length));
    if (chosen.length > 0) {
      onBulkAddQuestions(chosen);
    }
    setIsAutoSelecting(false);
  };

  const handleSelectAll = () => {
    const candidates = filteredQuestions.filter((q) => !selectedSet.has(q.id));
    if (candidates.length > 0) {
      onBulkAddQuestions(candidates);
    }
  };

  const handleAutoSelect = () => {
    handleSelectRandom(autoSelectCount);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-4xl w-full shadow-2xl space-y-5 my-8 max-h-[90vh] flex flex-col">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b pb-4 shrink-0">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center space-x-2">
              <span>{title}</span>
              <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-xs font-black">
                {selectedQuestionIds.length} Selected {targetCount ? `/ ${targetCount}` : ''}
              </span>
              <span className="text-xs font-semibold text-slate-400">
                ({filteredQuestions.length} matching in context)
              </span>
            </h3>
            <p className="text-xs text-slate-500">{subtitle}</p>
          </div>

          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Sourcing Ribbon */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 text-xs">
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-amber-600 shrink-0" />
            <div>
              <span className="font-extrabold text-amber-950">Quick Selection:</span>
              <p className="text-amber-800 text-[11px]">
                One-click shortcuts to populate questions from the currently filtered pool.
              </p>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleSelectAll}
              disabled={filteredQuestions.length === 0}
              className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-extrabold text-xs shadow-sm transition-all disabled:opacity-50"
            >
              Select All ({filteredQuestions.length})
            </button>
            <button
              type="button"
              onClick={() => handleSelectRandom(10)}
              disabled={filteredQuestions.length === 0}
              className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-extrabold text-xs shadow-sm transition-all disabled:opacity-50"
            >
              Select 10 Random
            </button>
            <button
              type="button"
              onClick={() => handleSelectRandom(20)}
              disabled={filteredQuestions.length === 0}
              className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 font-extrabold text-xs shadow-sm transition-all disabled:opacity-50"
            >
              Select 20 Random
            </button>

            <div className="flex items-center space-x-1 pl-2 border-l border-amber-200">
              <input
                type="number"
                min={1}
                max={100}
                value={autoSelectCount}
                onChange={(e) => setAutoSelectCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="w-14 p-1 rounded-xl border border-amber-300 bg-white font-black text-center text-xs"
              />
              <button
                type="button"
                onClick={handleAutoSelect}
                disabled={filteredQuestions.length === 0}
                className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs shadow-sm flex items-center space-x-1 transition-all disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3" />
                <span>Auto ({autoSelectCount})</span>
              </button>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 shrink-0 text-xs">
          {/* Search */}
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search in matching questions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-medium"
            />
          </div>

          {/* Difficulty */}
          <div>
            <select
              value={filterDifficulty}
              onChange={(e) => setFilterDifficulty(e.target.value)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
            >
              <option value="all">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          {/* PYQ / Practice */}
          <div>
            <select
              value={filterPyq}
              onChange={(e) => setFilterPyq(e.target.value as any)}
              className="w-full p-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold"
            >
              <option value="all">All Types (PYQ & Practice)</option>
              <option value="pyq">Only PYQs</option>
              <option value="practice">Only Practice</option>
            </select>
          </div>
        </div>

        {/* Scope Switcher Bar (when section or topic context is provided) */}
        {(sectionId || examTopicId) && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] shrink-0">
            <span className="font-bold text-slate-600">Pool Scope:</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {examTopicId && (
                <button
                  type="button"
                  onClick={() => setScopeMode('topic')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                    scopeMode === 'topic' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  This Topic
                </button>
              )}
              {sectionId && (
                <button
                  type="button"
                  onClick={() => setScopeMode('section')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                    scopeMode === 'section' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  This Section ({sectionPoolCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => setScopeMode('exam')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-all ${
                  scopeMode === 'exam' ? 'bg-brand-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                All Exam Questions ({examPoolCount})
              </button>
            </div>
          </div>
        )}

        {/* Question List */}
        <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-[300px]">
          {filteredQuestions.length > 0 ? (
            filteredQuestions.map((q) => {
              const isSelected = selectedSet.has(q.id);
              return (
                <div
                  key={q.id}
                  onClick={() => onToggleQuestion(q)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start justify-between gap-3 text-xs ${
                    isSelected
                      ? 'bg-brand-50/50 border-brand-300 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <div className="space-y-1.5 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-brand-700 bg-brand-50 px-2 py-0.5 rounded text-[10px]">
                        {(q as any).section?.name || q.subject?.name || 'General'}
                      </span>
                      {((q as any).exam_topic?.name || q.topic?.name) && (
                        <span className="text-[10px] text-slate-500 font-semibold bg-slate-100 px-1.5 py-0.5 rounded">
                          {(q as any).exam_topic?.name || q.topic?.name}
                        </span>
                      )}
                      {(q.is_pyq || q.origin_type === 'pyq') && (
                        <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[9px] font-extrabold uppercase">
                          PYQ
                        </span>
                      )}
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold uppercase ${
                        q.difficulty === 'easy' ? 'bg-emerald-50 text-emerald-700' :
                        q.difficulty === 'hard' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {q.difficulty}
                      </span>
                    </div>

                    <div className="font-semibold text-slate-900 leading-snug">
                      <MathRenderer content={q.question_text} />
                    </div>

                    <div className="text-[11px] text-slate-400">
                      Answer: <strong className="text-emerald-700">Option {q.correct_option}</strong>
                    </div>
                  </div>

                  {/* Toggle Button */}
                  <div className="shrink-0 pt-1">
                    <button
                      type="button"
                      className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-brand-600 text-white shadow-sm'
                          : 'border border-slate-200 text-slate-400 hover:border-brand-500 hover:text-brand-600'
                      }`}
                    >
                      {isSelected ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="text-center py-12 bg-slate-50 rounded-2xl text-slate-400 text-xs space-y-3">
              <p>
                No matching questions found in current filter
                {scopeMode !== 'exam' && examPoolCount > 0 ? ` (${examPoolCount} questions exist in this exam Question Bank)` : ''}.
              </p>
              {scopeMode !== 'exam' && examPoolCount > 0 && (
                <button
                  type="button"
                  onClick={() => setScopeMode('exam')}
                  className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-sm"
                >
                  Show All {examPoolCount} Exam Questions
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t shrink-0">
          <span className="text-xs font-bold text-slate-500">
            {selectedQuestionIds.length} questions attached
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
};

export default QuestionSelector;
