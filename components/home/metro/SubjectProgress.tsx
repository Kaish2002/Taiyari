import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { percentText, progressOf, stopNumbers, stopProgress, stopState, type Line, type Stage, type Stop } from '@/lib/metro/metroMap';
import { chapterIcon } from './chapterIcon';
import { STATE_TEXT } from './StopMark';

const SHOWN = 10;
const SHOWN_ON_PHONES = 5;
const RADIUS = 21;
const ROUND = 2 * Math.PI * RADIUS;

/** The icon of a chapter in a ring that closes with its questions. */
function Ring({ share, color, stop, isDone }: { share: number; color: string; stop: Stop; isDone: boolean }) {
  const Icon = isDone ? Check : chapterIcon(stop.name);
  return (
    <span aria-hidden className="relative flex h-12 w-12 shrink-0 items-center justify-center text-brand-950">
      <svg viewBox="0 0 48 48" className="absolute inset-0 -rotate-90">
        <circle cx={24} cy={24} r={RADIUS} fill={isDone ? color : '#fff'} stroke="#d5dcf8" strokeWidth={5} />
        {share > 0 && <circle cx={24} cy={24} r={RADIUS} fill="none" stroke={color} strokeWidth={5} strokeDasharray={`${Math.max(0.04, share) * ROUND} ${ROUND}`} />}
      </svg>
      <Icon className="relative h-5 w-5" strokeWidth={isDone ? 3 : 2} />
    </span>
  );
}

interface SubjectProgressProps {
  stage: Stage;
  nextId: string | null;
  /** The subject whose chapters are listed. */
  line: Line;
  onChoose: (line: Line) => void;
  hrefOf: (stop: Stop) => string;
  onTick: (stop: Stop) => void;
}

/** How much of each subject is done, and the chapters of the chosen one. */
export function SubjectProgress({ stage, nextId, line, onChoose, hrefOf, onTick }: SubjectProgressProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { isWritten } = stage;
  const isOpen = openId === line.id;
  const isWhole = isOpen || line.stops.length <= SHOWN + 1;
  // The next chapter is always among those that show
  const around = (count: number) => Math.max(0, Math.min(line.stops.findIndex((stop) => stop.id === nextId) - 1, line.stops.length - count));
  const from = isWhole ? 0 : around(SHOWN);
  const isWholeOnPhones = isOpen || line.stops.length <= SHOWN_ON_PHONES + 1;
  const phoneFrom = isWholeOnPhones ? 0 : around(SHOWN_ON_PHONES);
  const shown = isWhole ? line.stops : line.stops.slice(from, from + SHOWN);

  return (
    <section id="subjects" aria-labelledby="subjects-title" className="scroll-mt-20 rounded-[18px] bg-white p-4 lg:scroll-mt-28 lg:p-6">
      <h2 id="subjects-title" className="font-display text-xl font-extrabold tracking-tight lg:text-2xl">Practise by subject</h2>
      <div role="group" aria-label="Subject" className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]">
        {stage.lines.map((l) => {
          const progress = progressOf(l.stops, isWritten);
          const isChosen = l.id === line.id;
          return (
            <button key={l.id} type="button" aria-pressed={isChosen} onClick={() => onChoose(l)} className={`rounded-[14px] p-3 text-left max-sm:last:odd:col-span-2 lg:p-4 ${isChosen ? 'bg-[#17153d] text-white' : 'bg-brand-50 text-slate-900 hover:bg-brand-100'}`}>
              <span className="block truncate font-display text-[15px] font-extrabold lg:text-lg">{l.name}</span>
              <span className="mt-0.5 block text-[13px] font-semibold tabular-nums">{percentText(progress)} complete</span>
              <span aria-hidden className={`mt-2.5 block h-2 overflow-hidden rounded-full ${isChosen ? 'bg-white/20' : 'bg-brand-200'}`}><span className="block h-full rounded-full" style={{ background: l.color, width: progress.done > 0 ? `max(6px, ${(progress.done / progress.total) * 100}%)` : 0 }} /></span>
              <span className={`mt-2 block text-xs tabular-nums sm:text-[13px] ${isChosen ? 'text-brand-100' : 'text-slate-600'}`}>{progress.total > 0 ? `${progress.done.toLocaleString('en-IN')} of ${progress.total.toLocaleString('en-IN')} ${isWritten ? 'chapters' : 'solved'}` : 'No questions yet'}</span>
            </button>
          );
        })}
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {shown.map((stop, i) => {
          const state = stopState(stop, isWritten);
          const { done, total } = stopProgress(stop, isWritten);
          const isNext = stop.id === nextId;
          const isOnPhones = isWholeOnPhones || (from + i >= phoneFrom && from + i < phoneFrom + SHOWN_ON_PHONES);
          const row = `flex min-h-[68px] w-full items-center gap-3 rounded-[14px] px-3 py-2.5 text-left ${isNext ? 'bg-brand-100' : 'bg-brand-50/60'}`;
          const text = (
            <>
              <Ring share={total > 0 ? done / total : 0} color={line.color} stop={stop} isDone={state === 'done'} />
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[15px] font-bold leading-tight">{stop.name}</span>
                <span className="mt-1 block text-[13px] tabular-nums text-slate-600">{isWritten ? (stop.isTicked ? 'Done' : 'Tap when you have finished it') : state === 'closed' ? STATE_TEXT.closed : stop.answered > 0 ? stopNumbers(stop) : `0 of ${total.toLocaleString('en-IN')} solved`}</span>
              </span>
              {isNext ? <span className="shrink-0 rounded-lg bg-[#17153d] px-2 py-1 text-xs font-bold text-white">Next</span>
                : !isWritten && state !== 'closed' && <span className="shrink-0 text-[13px] font-bold tabular-nums text-slate-700">{percentText({ done, total })}</span>}
            </>
          );
          return (
            <li key={stop.id} className={isOnPhones ? 'flex' : 'hidden sm:flex'}>
              {isWritten ? <button type="button" role="checkbox" aria-checked={stop.isTicked} onClick={() => onTick(stop)} className={`${row} hover:bg-brand-100`}>{text}</button>
                : state === 'closed' ? <span className={row}>{text}</span>
                : <Link href={hrefOf(stop)} className={`${row} hover:bg-brand-100`}>{text}</Link>}
            </li>
          );
        })}
      </ul>
      {!isWholeOnPhones && <button type="button" onClick={() => setOpenId(line.id)} className={`mt-3 h-11 w-full rounded-xl bg-brand-50 text-sm font-bold text-brand-700 hover:bg-brand-100 ${isWhole ? 'sm:hidden' : ''}`}>All {line.stops.length} chapters</button>}
    </section>
  );
}
