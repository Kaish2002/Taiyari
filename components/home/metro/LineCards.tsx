import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { stopNumbers, stopState, type Line, type Stage, type Stop } from '@/lib/metro/metroMap';
import { STATE_TEXT, StopMark } from './StopMark';

interface LineCardsProps {
  stage: Stage;
  hrefOf: (stop: Stop) => string;
  onTick: (stop: Stop) => void;
  openId: string | null;
  onToggle: (line: Line) => void;
}

/** One card per subject under the map. An open card lists all of its chapters, also those without a name on the map. */
export function LineCards({ stage, hrefOf, onTick, openId, onToggle }: LineCardsProps) {
  const open = stage.lines.find((line) => line.id === openId);
  return (
    <section id="stops" aria-label="All chapters" className="hidden scroll-mt-24 xl:block">
      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.min(4, stage.lines.length)}, minmax(0, 1fr))` }}>
        {stage.lines.map((line) => {
          const done = line.stops.filter((stop) => stopState(stop, stage.isWritten) === 'done').length;
          const isOpen = line === open;
          return (
            <button key={line.id} type="button" aria-expanded={isOpen} aria-controls="stops-list" onClick={() => onToggle(line)} className={`flex items-center gap-4 rounded-[18px] bg-white p-4 text-left hover:bg-brand-50 ${isOpen ? 'ring-[3px] ring-brand-950' : ''}`}>
              <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-lg font-extrabold text-brand-950" style={{ background: line.color }}>{line.name.slice(0, 1)}{/\d$/.exec(line.name)?.[0]}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-display text-lg font-extrabold leading-tight">{line.name} line</span>
                <span className="text-sm text-slate-600">{done} of {line.stops.length} stops done</span>
              </span>
              <ChevronDown aria-hidden className={`h-5 w-5 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
          );
        })}
      </div>
      <div id="stops-list">
        {open && (
          <ul className="mt-4 grid grid-cols-2 gap-x-8 rounded-[18px] bg-white px-6 py-3">
            {open.stops.map((stop) => {
              const state = stopState(stop, stage.isWritten);
              const text = (
                <>
                  <svg aria-hidden viewBox="0 0 30 30" className="h-8 w-8 shrink-0 rounded-lg bg-[#17153d]"><StopMark x={15} y={15} r={8.5} state={state} color={open.color} /></svg>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold leading-snug">{stop.name}</span>
                    <span className="text-[13px] text-slate-600">{stop.answered > 0 ? stopNumbers(stop) : STATE_TEXT[state]}</span>
                  </span>
                </>
              );
              const row = 'flex min-h-[60px] w-full items-center gap-3.5 border-b border-slate-200 py-2 text-left';
              return (
                <li key={stop.id}>
                  {stage.isWritten ? <button type="button" role="checkbox" aria-checked={stop.isTicked} onClick={() => onTick(stop)} className={row}>{text}</button>
                    : state === 'closed' ? <span className={row}>{text}</span>
                    : <Link href={hrefOf(stop)} className={`${row} hover:text-brand-700`}>{text}</Link>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
