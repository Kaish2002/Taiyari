'use client';

import React, { useId } from 'react';
import { Search, X } from 'lucide-react';
import type { Exam, ExamSection, ExamTopic } from '@/lib/types';
import { QUESTION_CHECKS } from '@/lib/admin/questionChecks';
import type { QuestionCounts } from '@/lib/admin/overview';

export interface BankFilterChange {
  exam?: string;
  subject?: string;
  topic?: string;
  difficulty?: string;
  source?: string;
  show?: string;
}

interface QuestionBankFiltersProps {
  exams: Exam[];
  sections: ExamSection[];
  topics: ExamTopic[];
  examId: string;
  sectionId: string;
  topicId: string;
  difficulty: string;
  source: string;
  /** '', 'published' or one of QUESTION_CHECKS. */
  show: string;
  search: string;
  counts: QuestionCounts | null;
  onChange: (change: BankFilterChange) => void;
  onSearch: (text: string) => void;
}

const SOURCES = [
  ['pyq', 'PYQ papers'],
  ['mock', 'Made for mock tests'],
  ['practice_set', 'Made for practice sets'],
  ['imported', 'Uploaded in bulk'],
  ['manual', 'Added by hand'],
];

function Select({ label, value, all, options, disabled, onChange }: {
  label: string; value: string; all: string; options: Array<[string, string]>; disabled?: boolean; onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-700">{label}</label>
      <select id={id} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-500">
        <option value="">{all}</option>
        {options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select>
    </div>
  );
}

export function QuestionBankFilters(props: QuestionBankFiltersProps) {
  const { exams, sections, topics, examId, sectionId, topicId, difficulty, source, show, search, counts, onChange, onSearch } = props;
  const lists = [{ id: '', label: 'All' }, { id: 'published', label: 'Live' }, ...QUESTION_CHECKS]
    .map((l) => ({ id: l.id, label: l.label, count: counts?.[(l.id || 'all') as keyof QuestionCounts] }))
    // Lists with nothing in them are left out, except the one that is open
    .filter((l) => l.id === '' || l.id === 'published' || l.id === show || l.count);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-3.5 h-5 w-5 text-slate-500" aria-hidden="true" />
        <input
          type="text"
          aria-label="Search questions"
          placeholder="Question number (AP11) or words from the question"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="min-h-12 w-full rounded-xl border border-slate-300 bg-white pl-12 pr-12 text-base text-slate-900"
        />
        {search && (
          <button type="button" aria-label="Clear search" onClick={() => onSearch('')} className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Select label="Exam" value={examId} all="All exams" options={exams.map((e) => [e.id, e.name])} onChange={(exam) => onChange({ exam, subject: '', topic: '' })} />
        <Select label="Subject" value={sectionId} all={examId ? 'All subjects' : 'Choose an exam first'} disabled={!examId} options={sections.map((s) => [s.id, s.name])} onChange={(subject) => onChange({ subject, topic: '' })} />
        <Select label="Topic" value={topicId} all={sectionId ? 'All topics' : 'Choose a subject first'} disabled={!sectionId} options={topics.map((t) => [t.id, t.name])} onChange={(topic) => onChange({ topic })} />
        <Select label="Difficulty" value={difficulty} all="Any difficulty" options={[['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']]} onChange={(d) => onChange({ difficulty: d })} />
        <Select label="Where it came from" value={source} all="Anywhere" options={SOURCES as Array<[string, string]>} onChange={(s) => onChange({ source: s })} />
      </div>
      <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
        {lists.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={show === l.id}
            onClick={() => onChange({ show: l.id })}
            className={`min-h-10 rounded-full px-4 text-sm font-semibold ${show === l.id ? 'bg-slate-900 text-white' : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'}`}
          >
            {l.label}{l.count !== undefined && ` ${l.count.toLocaleString('en-IN')}`}
          </button>
        ))}
      </div>
    </div>
  );
}
