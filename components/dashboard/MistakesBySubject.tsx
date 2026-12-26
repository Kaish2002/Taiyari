'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { chapterIcon } from '@/components/home/metro/chapterIcon';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { bySubject, type Mistake, type SubjectMistakes } from '@/lib/dashboard/mistakes';
import { fetchSolutions, type QuestionSolution } from '@/lib/practice/solutions';
import { AnswerBubbles } from './Bubbles';

const SHOWN = 5;

type Solutions = Record<string, QuestionSolution>;

/** One wrong answer. Tapping it opens the solution. */
function MistakeRow({ mistake, solution, note }: { mistake: Mistake; solution?: QuestionSolution; /** Instead of a solution, while there is none. */ note: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  return (
    <li className="border-t border-slate-200">
      <h4>
        <button type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setIsOpen(!isOpen)} className="block w-full px-4 py-3.5 text-left hover:bg-slate-50">
          {mistake.chapter && <span className="mb-1 block text-xs leading-4 text-slate-600">{mistake.chapter}</span>}
          <MathRenderer text={mistake.text} className={`text-[15px] !font-semibold !leading-[1.4] ${isOpen ? '' : 'line-clamp-2'}`} />
          <span className="mt-2.5 flex items-center justify-between gap-3">
            <AnswerBubbles chosen={mistake.chosen} correct={solution?.correct_option ?? null} />
            <span className="flex items-center gap-1 text-[13px] font-bold text-brand-700">Solution <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} /></span>
          </span>
        </button>
      </h4>
      {isOpen && (
        <div id={panelId} className="px-4 pb-4 pt-2">
          <div className="text-sm leading-relaxed text-slate-700"><MathRenderer text={solution?.explanation || note} /></div>
          <Link href={`/pyqs/practice?qid=${mistake.questionId}`} className="mt-3 flex h-11 items-center justify-center rounded-xl border-2 border-slate-900 text-sm font-bold hover:bg-slate-100 sm:inline-flex sm:px-6">Try it again</Link>
        </div>
      )}
    </li>
  );
}

function Subject({ group, most }: { group: SubjectMistakes; /** Mistakes of the subject with the most. */ most: number }) {
  const [isOpen, setIsOpen] = useState(false);
  const [limit, setLimit] = useState(SHOWN);
  const [solutions, setSolutions] = useState<Solutions>({});
  const [hasFailed, setHasFailed] = useState(false);
  const panelId = useId();
  const { subject, mistakes } = group;
  const Icon = chapterIcon(subject);
  const shown = mistakes.slice(0, limit);
  // The answers are only asked for once they can be seen
  const missing = isOpen ? shown.map((mistake) => mistake.questionId).filter((id) => !solutions[id]).join('|') : '';

  useEffect(() => {
    if (!missing) return;
    let isCurrent = true;
    setHasFailed(false);
    fetchSolutions(missing.split('|'))
      .then((found) => { if (isCurrent && Object.keys(found).length > 0) setSolutions((all) => ({ ...all, ...found })); })
      .catch((err) => { console.error('Could not load the solutions:', err); if (isCurrent) setHasFailed(true); });
    return () => { isCurrent = false; };
  }, [missing]);

  return (
    <li className="overflow-hidden rounded-[14px] bg-white">
      <h3>
        <button type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setIsOpen(!isOpen)} className="flex min-h-[76px] w-full items-center gap-3.5 px-4 py-3 text-left hover:bg-slate-50">
          <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-800"><Icon className="h-5 w-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-3">
              <span className="font-display text-base font-extrabold leading-tight">{subject}</span>
              <span className="shrink-0 text-[13px] font-semibold tabular-nums text-slate-700">{mistakes.length} {mistakes.length === 1 ? 'mistake' : 'mistakes'}</span>
            </span>
            <span aria-hidden className="mt-2 block h-1.5 overflow-hidden rounded-full bg-slate-200"><span className="block h-full rounded-full bg-rose-600" style={{ width: `${(mistakes.length / most) * 100}%` }} /></span>
          </span>
          <ChevronDown aria-hidden className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </h3>
      {isOpen && (
        <div id={panelId}>
          <ul>{shown.map((mistake) => <MistakeRow key={mistake.id} mistake={mistake} solution={solutions[mistake.questionId]} note={hasFailed ? 'The solution could not be loaded. Close the subject and open it again.' : solutions[mistake.questionId] ? 'This question has no written solution yet.' : 'Loading the solution…'} />)}</ul>
          {mistakes.length > limit && <button type="button" onClick={() => setLimit(limit + 10)} className="h-12 w-full border-t border-slate-200 text-sm font-bold text-brand-700 hover:bg-slate-50">Show {Math.min(10, mistakes.length - limit)} more</button>}
        </div>
      )}
    </li>
  );
}

/** Wrong answers in a card for each subject, the one with the most first. */
export function MistakesBySubject({ mistakes }: { mistakes: Mistake[] }) {
  const groups = bySubject(mistakes);
  return <ul className="space-y-2.5">{groups.map((group) => <Subject key={group.subject} group={group} most={groups[0].mistakes.length} />)}</ul>;
}
