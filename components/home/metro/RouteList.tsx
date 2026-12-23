'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import type { ExamStop } from '@/lib/exams/nextExams';
import { stopTitle } from '@/lib/metro/labels';
import { stopNumbers, stopState, type Line, type Stage, type Stop, type StopState } from '@/lib/metro/metroMap';
import { dayText, daysLeftText } from './goal';
import { NIGHT, STATE_TEXT } from './StopMark';

const SHOWN = 4;
const ROW = 'relative flex min-h-[58px] w-full items-center gap-4 py-2 text-left';
/** The coloured line behind the marks of a row. */
const RAIL = 'absolute left-[13.5px] w-[9px]';

function Mark({ state, isNext, color }: { state: StopState; isNext: boolean; color: string }) {
  const isBig = isNext || state === 'done' || state === 'started';
  return (
    <span aria-hidden className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[4px] ${isBig ? 'h-9 w-9 border-white' : 'mx-1 h-7 w-7'}`} style={{ borderColor: isBig ? undefined : state === 'closed' ? '#8b8aa6' : NIGHT, background: state === 'done' ? color : state === 'closed' ? NIGHT : '#fff', color: NIGHT }}>
      {state === 'started' && <i className="absolute inset-y-0 left-0 w-1/2" style={{ background: color }} />}
      {state === 'done' && <Check strokeWidth={4} className="h-4 w-4" />}
    </span>
  );
}

interface LineRouteProps {
  line: Line;
  isWritten: boolean;
  nextId: string | null;
  hrefOf: (stop: Stop) => string;
  onTick: (stop: Stop) => void;
  /** All chapters from the start, not only those around the next one. */
  isOpen: boolean;
  onOpen: () => void;
  /** Whether the coloured line goes on below, to the exam. */
  goesOn: boolean;
}

/** One subject from top to bottom, as in a metro app: the stop before the next one, and what follows. */
function LineRoute({ line, isWritten, nextId, hrefOf, onTick, isOpen, onOpen, goesOn }: LineRouteProps) {
  const { stops } = line;
  const nextAt = stops.findIndex((stop) => stop.id === nextId);
  const firstOpen = stops.findIndex((stop) => stopState(stop, isWritten) !== 'done');
  const at = nextAt >= 0 ? nextAt : Math.max(0, firstOpen);
  // One hidden stop is no reason for a button
  const isWhole = isOpen || stops.length <= SHOWN + 1;
  const start = isWhole ? 0 : Math.max(0, Math.min(at - 1, stops.length - SHOWN));
  const shown = isWhole ? stops : stops.slice(start, start + SHOWN);

  return (
    <ol>
      {shown.map((stop, i) => {
        const state = stopState(stop, isWritten);
        const isNext = stop.id === nextId;
        const text = (
          <>
            <Mark state={state} isNext={isNext} color={line.color} />
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-3">
                <span className={`font-display leading-tight ${isNext ? 'text-xl font-extrabold' : 'text-base font-bold'} ${state === 'closed' ? 'text-brand-100' : ''}`}>{isNext ? stopTitle(stop.name) : stop.name}</span>
                {isNext && !isWritten && <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-brand-950">Next stop</span>}
                {isWritten && <span className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-bold ${stop.isTicked ? 'bg-white/10 text-white' : 'bg-white text-brand-950'}`}>{stop.isTicked ? 'Done' : 'Tick off'}</span>}
              </span>
              {!isWritten && (stop.answered > 0 || state === 'closed') && <span className="mt-0.5 block text-[13px] leading-snug text-brand-200">{stop.answered > 0 ? stopNumbers(stop) : STATE_TEXT.closed}</span>}
            </span>
          </>
        );
        return (
          <li key={stop.id} className="relative">
            <span aria-hidden className={`${RAIL} ${i === 0 && start === 0 ? 'top-1/2' : 'top-0'} ${isWhole && i === shown.length - 1 && !goesOn ? 'bottom-1/2' : 'bottom-0'}`} style={{ background: line.color }} />
            {isWritten ? <button type="button" role="checkbox" aria-checked={stop.isTicked} aria-label={stop.name} onClick={() => onTick(stop)} className={ROW}>{text}</button>
              : state === 'closed' ? <span className={ROW}>{text}</span>
              : <Link href={hrefOf(stop)} className={`${ROW} active:opacity-80`}>{text}</Link>}
          </li>
        );
      })}
      {!isWhole && (
        <li className="relative">
          <span aria-hidden className={`${RAIL} top-0 ${goesOn ? 'bottom-0' : 'bottom-2 rounded-b-full'}`} style={{ background: line.color }} />
          <button type="button" onClick={onOpen} className="relative flex min-h-[52px] w-full items-center gap-4 text-left text-sm font-bold text-brand-100">
            <span aria-hidden className="flex w-9 flex-col items-center gap-1.5">{[0, 1, 2].map((dot) => <i key={dot} className="h-1.5 w-1.5 rounded-full" style={{ background: NIGHT }} />)}</span>
            {start === 0 ? `${stops.length - SHOWN} more stops` : `All ${stops.length} stops`}
          </button>
        </li>
      )}
    </ol>
  );
}

interface GoalsProps {
  goal: ExamStop;
  later: ExamStop[];
  examName: string | null;
  mocksHref: string | null;
  /** Colour of the line that arrives here. */
  lead?: string;
}

/** The end of the route: mock tests, the exam, and the stages after it. */
function Goals({ goal, later, examName, mocksHref, lead }: GoalsProps) {
  const goalText = goal.date ? [dayText(goal.date), daysLeftText(goal.date)].filter(Boolean).join(', ') : [examName, goal.note].filter(Boolean).join('. ');
  const text = (name: string, note: string | null | undefined) => (
    <span className="min-w-0 flex-1">
      <span className="block font-display text-base font-extrabold leading-tight">{name}</span>
      <span className="text-[13px] text-brand-200">{note}</span>
    </span>
  );
  const mocks = (
    <>
      <span aria-hidden className={`h-9 w-9 shrink-0 rounded-xl border-[4px] bg-[#17153d] ${mocksHref ? 'border-white' : 'border-[#8b8aa6]'}`} />
      {text('Mock tests', mocksHref ? 'Full papers against the clock' : 'Not open yet')}
    </>
  );
  return (
    <ol className={lead ? '' : 'md:flex md:flex-wrap md:gap-x-12 md:gap-y-1'}>
      {examName && (
        <li className="relative">
          {lead && <span aria-hidden className={`${RAIL} inset-y-0`} style={{ background: lead }} />}
          {mocksHref ? <Link href={mocksHref} className={`${ROW} active:opacity-80`}>{mocks}</Link> : <span className={ROW}>{mocks}</span>}
        </li>
      )}
      {[goal, ...later].map((stop, i) => (
        <li key={stop.name} className="relative">
          {lead && i === 0 && <span aria-hidden className={`${RAIL} bottom-1/2 top-0`} style={{ background: lead }} />}
          {lead && i > 0 && <span aria-hidden className="absolute -top-3 left-4 h-6 border-l-[4px] border-dotted border-brand-200" />}
          <span className={ROW}>
            <span aria-hidden className={`h-9 w-9 shrink-0 rounded-full border-[4px] ${i === 0 ? 'border-white bg-saffron-400' : 'border-brand-200'}`} />
            {text(stop.name, i === 0 ? goalText : stop.date ? `From ${dayText(stop.date)}` : stop.note)}
          </span>
        </li>
      ))}
    </ol>
  );
}

interface RouteListProps {
  stage: Stage;
  nextId: string | null;
  goal: ExamStop;
  later: ExamStop[];
  examName: string | null;
  mocksHref: string | null;
  hrefOf: (stop: Stop) => string;
  onTick: (stop: Stop) => void;
  /** Set by "Other stops". */
  isOpen: boolean;
  onOpen: () => void;
}

/** The route for phones and tablets: one line at a time on a phone, all lines side by side on a tablet. */
export function RouteList({ stage, nextId, goal, later, examName, mocksHref, hrefOf, onTick, isOpen, onOpen }: RouteListProps) {
  const nextLine = stage.lines.find((line) => line.stops.some((stop) => stop.id === nextId)) ?? stage.lines[0];
  const [chosenId, setChosenId] = useState<string | null>(null);
  const line = stage.lines.find((l) => l.id === chosenId) ?? nextLine;
  const route = { isWritten: stage.isWritten, nextId, hrefOf, onTick, isOpen, onOpen };
  const goals = { goal, later, examName, mocksHref };
  const n = stage.lines.length;

  return (
    <div className="text-white">
      <div className="rounded-[18px] bg-white/[0.07] p-4 md:hidden">
        {n > 1 && (
          <div role="group" aria-label="Subject" className="scrollbar-none -mx-4 mb-2 flex gap-1.5 overflow-x-auto px-4">
            {stage.lines.map((l) => (
              <button key={l.id} type="button" aria-pressed={l === line} onClick={() => setChosenId(l.id)} className={`flex h-10 flex-auto items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[13px] font-bold ${l === line ? 'bg-white text-brand-950' : 'bg-white/10'}`}>
                <i aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: l.color }} />{l.name}
              </button>
            ))}
          </div>
        )}
        <LineRoute key={line.id} line={line} goesOn {...route} />
        <Goals lead={line.color} {...goals} />
      </div>

      {/* The exam fills what the last row of lines leaves free */}
      <div className="hidden gap-4 md:grid md:grid-cols-2 lg:grid-cols-3">
        {stage.lines.map((l) => (
          <section key={l.id} aria-label={l.name} className="rounded-[18px] bg-white/[0.07] p-5">
            <h2 className="mb-2 inline-block rounded-full px-3.5 py-1 font-display text-[15px] font-extrabold" style={{ background: l.color, color: NIGHT }}>{l.name}</h2>
            <LineRoute line={l} goesOn={false} {...route} />
          </section>
        ))}
        <section aria-label="The exam" className={`self-start rounded-[18px] bg-white/[0.07] px-5 py-3 ${n % 2 === 0 ? 'md:col-span-2' : ''} ${['lg:col-span-3', 'lg:col-span-2', 'lg:col-span-1'][n % 3]}`}><Goals {...goals} /></section>
      </div>
    </div>
  );
}
