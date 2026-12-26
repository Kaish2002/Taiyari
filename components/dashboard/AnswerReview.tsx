'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronRight, CircleHelp } from 'lucide-react';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { dateParts, getCategoryLook } from '@/components/live-forms/liveFormUi';
import type { Mistake } from '@/lib/dashboard/mistakes';
import type { SavedItem } from '@/lib/dashboard/savedItems';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { MistakesBySubject } from './MistakesBySubject';
import { StubBites } from './TodaysPlan';

const SHOWN = 3;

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

interface AnswerReviewProps {
  mistakes: Mistake[];
  saved: SavedItem[];
  savedCount: number;
  /** Earlier mistakes that practice asks again today, and the day of the next one. */
  dueCount: number;
  nextDueAt: string | null;
}

/** Below the plan: earlier mistakes and saved things. What is empty is left out. */
export function AnswerReview({ mistakes, saved, savedCount, dueCount, nextDueAt }: AnswerReviewProps) {
  const [tab, setTab] = useState<'mistakes' | 'saved'>('mistakes');
  const [isLong, setIsLong] = useState(false);

  const tabs = [
    { id: 'mistakes' as const, label: 'Mistakes', title: 'Mistakes by subject', count: mistakes.length },
    { id: 'saved' as const, label: 'Saved', title: 'Saved', count: savedCount },
  ].filter((t) => t.count > 0);
  if (tabs.length === 0) return null;
  const current = tabs.find((t) => t.id === tab) ?? tabs[0];
  const limit = isLong ? saved.length : SHOWN;
  const wideButton = 'flex h-11 w-full items-center justify-center rounded-xl text-sm font-bold text-brand-700 hover:bg-brand-200';

  return (
    <section id="mistakes" aria-labelledby="review-title" className="scroll-mt-24 space-y-3">
      {tabs.length > 1 && (
        <div role="group" aria-label="Show" className="flex gap-2">
          {tabs.map((t) => (
            <button key={t.id} type="button" aria-pressed={t === current} onClick={() => { setTab(t.id); setIsLong(false); }} className={`h-11 flex-auto whitespace-nowrap rounded-full px-2.5 font-display text-[15px] font-extrabold max-[359px]:text-sm sm:flex-none sm:px-5 ${t === current ? 'bg-brand-950 text-white' : 'bg-white text-slate-900 hover:bg-brand-50'}`}>
              {t.label} {t.count}
            </button>
          ))}
        </div>
      )}
      <h2 id="review-title" className={current.id === 'saved' && tabs.length > 1 ? 'sr-only' : 'font-display text-xl font-extrabold tracking-tight sm:text-2xl'}>{current.title}</h2>
      {current.id === 'mistakes' ? (
        <>
          {(dueCount > 0 || nextDueAt) && (
            <p className="!mt-1 text-sm text-slate-700">
              {dueCount > 0 ? `${dueCount} ${dueCount === 1 ? 'is' : 'are'} due again. Practice mixes ${dueCount === 1 ? 'it' : 'them'} in.` : `Practice asks them again from ${formatIndianDate(nextDueAt)}.`}
            </p>
          )}
          <MistakesBySubject mistakes={mistakes} />
        </>
      ) : (
        <>
          <ul className="space-y-2.5">{saved.slice(0, limit).map((item) => <SavedTicket key={item.id} item={item} />)}</ul>
          {saved.length > limit
            ? <button type="button" onClick={() => setIsLong(true)} className={wideButton}>Show {saved.length - limit} more</button>
            : <Link href="/bookmarks" className={wideButton}>See everything you saved</Link>}
        </>
      )}
    </section>
  );
}
