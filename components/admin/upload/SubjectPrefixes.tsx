'use client';

import React, { useState } from 'react';
import { Hash } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { ExamSection } from '@/lib/types';
import { isValidQuestionPrefix } from '@/lib/questions/questionCode';

interface SubjectPrefixesProps {
  sections: ExamSection[];
  stageName: (section: ExamSection) => string;
  onSaved: () => Promise<void> | void;
}

/** Shows how the questions of each subject will be numbered, and asks for prefixes that are not set. */
export function SubjectPrefixes({ sections, stageName, onSaved }: SubjectPrefixesProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  if (sections.length === 0) return null;

  const ready = sections.filter((s) => s.question_prefix);
  const missing = sections.filter((s) => !s.question_prefix);

  const save = async (section: ExamSection) => {
    const prefix = (drafts[section.id] || '').trim().toUpperCase();
    if (!isValidQuestionPrefix(prefix)) {
      setError('A prefix is 2 to 4 letters, such as AP.');
      return;
    }
    setSavingId(section.id);
    setError('');
    const { data, error: saveError } = await supabase
      .from('exam_sections')
      .update({ question_prefix: prefix })
      .eq('id', section.id)
      .select('id');
    if (saveError || !data?.length) {
      setError(
        saveError?.message.includes("'question_prefix' column")
          ? 'The database update for question numbers has not been run yet.'
          : saveError?.message || 'You do not have permission to change this exam.'
      );
    } else {
      await onSaved();
    }
    setSavingId(null);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <p className="flex items-center gap-2 text-sm font-bold text-slate-800">
        <Hash className="w-4 h-4 text-brand-600" aria-hidden="true" />
        Question numbers
      </p>
      {ready.length > 0 && (
        <p className="text-sm text-slate-600">
          {ready.map((s) => `${s.name}: ${s.question_prefix}1, ${s.question_prefix}2...`).join('  ·  ')}
        </p>
      )}
      {missing.length > 0 && (
        <>
          <p className="text-sm text-slate-600">
            Set the letters these subjects start with. Without them, questions get general numbers such as A106.
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {missing.map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <label htmlFor={`prefix-${s.id}`} className="flex-1 min-w-0 truncate text-sm font-semibold text-slate-700">
                  {s.name}
                  {stageName(s) && <span className="font-normal text-slate-500"> ({stageName(s)})</span>}
                </label>
                <input
                  id={`prefix-${s.id}`}
                  maxLength={4}
                  value={drafts[s.id] || ''}
                  onChange={(e) => setDrafts({ ...drafts, [s.id]: e.target.value.toUpperCase() })}
                  placeholder="AP"
                  className="w-20 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-sm uppercase"
                />
                <button
                  type="button"
                  onClick={() => save(s)}
                  disabled={savingId !== null || !(drafts[s.id] || '').trim()}
                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-bold text-white disabled:opacity-40"
                >
                  {savingId === s.id ? 'Saving' : 'Save'}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      {error && <p role="alert" className="text-sm font-semibold text-rose-700">{error}</p>}
    </div>
  );
}
