'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronDown, ChevronRight, CircleHelp } from 'lucide-react';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { FormTicket } from '@/components/live-forms/FormTickets';
import { dateParts, getCategoryLook } from '@/components/live-forms/liveFormUi';
import { useSavedForms } from '@/components/live-forms/useSavedForms';
import type { SavedItem } from '@/lib/dashboard/savedItems';
import type { LiveForm } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { AnswerBubbles } from './Bubbles';
import { StubBites } from './TodaysPlan';
import type { Mistake } from './useDashboard';

const SHOWN = 3;

/** One wrong answer. Tapping it tears open the solution. */
function MistakeTicket({ mistake }: { mistake: Mistake }) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  return (
    <li>
      <h3>
        <button type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setIsOpen(!isOpen)} className="block w-full rounded-[14px] bg-white px-4 py-3 text-left active:bg-slate-50">
          <span className="block text-xs leading-4 text-slate-600">{mistake.subject}</span>
          <MathRenderer text={mistake.text} className={`mt-1 text-[15px] !font-semibold !leading-[1.4] ${isOpen ? '' : 'line-clamp-2'}`} />
          <span className="mt-2.5 flex items-center justify-between gap-3">
            <AnswerBubbles chosen={mistake.chosen} correct={mistake.correct} />
            <span className="flex items-center gap-1 text-[13px] font-bold text-brand-700">Solution <ChevronDown aria-hidden className={`h-4 w-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} /></span>
          </span>
        </button>
      </h3>
      <div id={panelId} inert={!isOpen} className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <div className="rounded-[14px] border-t-2 border-dashed border-slate-300 bg-white px-4 pb-4 pt-3">
            <div className="text-sm leading-relaxed text-slate-700"><MathRenderer text={mistake.solution || 'This question has no written solution yet.'} /></div>
            <Link href={`/pyqs/practice?qid=${mistake.questionId}`} className="mt-3 flex h-11 items-center justify-center rounded-xl border-2 border-slate-900 text-sm font-bold active:bg-slate-100 sm:inline-flex sm:px-6">Try it again</Link>
          </div>
        </div>
      </div>
    </li>
  );
}

/** A saved form shows its last date on the stub, like the tickets on the Live Forms page. */
function SavedTicket({ item }: { item: SavedItem }) {
  const date = item.form && dateParts(item.form.lastDate);
  const Icon = item.kind === 'question' ? CircleHelp : Bookmark;
  const stub = item.form ? (item.form.isClosed ? 'bg-slate-500' : getCategoryLook(item.form.category).solid) : item.kind === 'question' ? 'bg-brand-600' : 'bg-slate-700';
  return (
    <li>
      <Link href={item.href} className="group relative flex min-h-[72px] overflow-hidden rounded-[14px] bg-white active:bg-slate-50">
        <span className={`flex w-[62px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white text-white ${stub}`}>
          {date ? (
            <>
              <span className="sr-only">Last date {formatIndianDate(item.form?.lastDate)}. </span>
              <span aria-hidden className="font-display text-2xl font-extrabold leading-none">{date.day}</span>
              <span aria-hidden className="mt-1 text-xs font-bold leading-none">{date.month}</span>
            </>
          ) : <Icon aria-hidden className="h-6 w-6" />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center py-2.5 pl-3.5">
          {item.kind === 'question'
            ? <MathRenderer text={item.title} className="line-clamp-2 text-[15px] !font-semibold !leading-[1.35] group-hover:text-brand-700" />
            : <span className="line-clamp-2 font-display text-[15px] font-extrabold leading-[1.25] group-hover:text-brand-700">{item.title}</span>}
          <span className={`mt-0.5 text-[13px] leading-4 ${item.form?.isUrgent ? 'font-bold text-rose-700' : 'text-slate-600'}`}>{item.detail}</span>
        </span>
        <span className="flex shrink-0 items-center pl-2 pr-2.5"><ChevronRight aria-hidden className="h-4 w-4 text-slate-500" /></span>
        <StubBites />
      </Link>
    </li>
  );
}

/** The same tickets as on the Live Forms page, to open, apply or save. */
function FormList({ forms, onStored }: { forms: LiveForm[]; onStored: () => void }) {
  const { savedIds, toggleSaved } = useSavedForms(onStored);
  return forms.map((form) => <FormTicket key={form.id} form={form} isSaved={savedIds.has(form.id)} onToggleBookmark={toggleSaved} />);
}

interface AnswerReviewProps {
  mistakes: Mistake[];
  saved: SavedItem[];
  savedCount: number;
  /** Earlier mistakes that practice asks again today, and the day of the next one. */
  dueCount: number;
  nextDueAt: string | null;
  /** The government forms that close next. */
  forms: LiveForm[];
  openFormCount: number;
  onFormSaved: () => void;
}

/** Below the plan: earlier mistakes, saved things and the forms that close next. What is empty is left out. */
export function AnswerReview({ mistakes, saved, savedCount, dueCount, nextDueAt, forms, openFormCount, onFormSaved }: AnswerReviewProps) {
  const [tab, setTab] = useState<'mistakes' | 'saved' | 'forms'>('mistakes');
  const [isLong, setIsLong] = useState(false);

  const tabs = [
    { id: 'mistakes' as const, label: 'Mistakes', title: 'Your mistakes', count: mistakes.length },
    { id: 'saved' as const, label: 'Saved', title: 'Saved', count: savedCount },
    { id: 'forms' as const, label: 'Forms', title: 'Forms closing next', count: openFormCount },
  ].filter((t) => t.count > 0);
  if (tabs.length === 0) return null;
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  const total = { mistakes: mistakes.length, saved: saved.length, forms: 0 }[current.id];
  const limit = isLong ? total : SHOWN;
  const wideButton = 'flex h-11 w-full items-center justify-center rounded-xl text-sm font-bold text-brand-700 hover:bg-brand-200';

  return (
    <section id="mistakes" aria-labelledby="review-title" className="scroll-mt-24 space-y-2.5">
      <h2 id="review-title" className={tabs.length > 1 ? 'sr-only' : 'font-display text-xl font-extrabold tracking-tight sm:text-2xl'}>
        {current.title}
      </h2>
      {tabs.length > 1 && (
        <div role="group" aria-label="Show" className="flex gap-2">
          {tabs.map((t) => (
            <button key={t.id} type="button" aria-pressed={t === current} onClick={() => { setTab(t.id); setIsLong(false); }} className={`h-11 flex-auto whitespace-nowrap rounded-full px-2.5 font-display text-[15px] font-extrabold max-[359px]:text-sm sm:flex-none sm:px-5 ${t === current ? 'bg-brand-950 text-white' : 'bg-white text-slate-900 hover:bg-brand-50'}`}>
              {t.label} {t.count}
            </button>
          ))}
        </div>
      )}
      {current.id === 'mistakes' && (dueCount > 0 || nextDueAt) && (
        <p className="text-sm text-slate-700">
          {dueCount > 0 ? `${dueCount} ${dueCount === 1 ? 'is' : 'are'} due again. Practice mixes ${dueCount === 1 ? 'it' : 'them'} in.` : `Practice asks them again from ${formatIndianDate(nextDueAt)}.`}
        </p>
      )}
      <ul className="space-y-2.5">
        {current.id === 'mistakes' && mistakes.slice(0, limit).map((mistake) => <MistakeTicket key={mistake.id} mistake={mistake} />)}
        {current.id === 'saved' && saved.slice(0, limit).map((item) => <SavedTicket key={item.id} item={item} />)}
        {current.id === 'forms' && <FormList forms={forms} onStored={onFormSaved} />}
      </ul>
      {total > limit ? (
        <button type="button" onClick={() => setIsLong(true)} className={wideButton}>Show {total - limit} more</button>
      ) : current.id === 'saved' ? (
        <Link href="/bookmarks" className={wideButton}>See everything you saved</Link>
      ) : current.id === 'forms' && (
        <Link href="/live-forms" className={wideButton}>See all {openFormCount} open forms</Link>
      )}
    </section>
  );
}
