import Link from 'next/link';
import { stopLabel } from '@/lib/metro/labels';
import { percentText, progressOf, stopNumbers, stopProgress, stopState, type Line, type Stop } from '@/lib/metro/metroMap';
import { NIGHT, STATE_TEXT, StopMark } from './StopMark';

interface RouteLineProps {
  line: Line;
  isWritten: boolean;
  nextId: string | null;
  /** How many chapters fit. The rest hide behind a button. */
  room: number;
  /** The name of the subject and how much of it is done, before the line. */
  hasName?: boolean;
  hrefOf: (stop: Stop) => string;
  onTick: (stop: Stop) => void;
  onMore: (line: Line) => void;
}

/** One subject as a slim line. Around the next stop when not every chapter fits. */
export function RouteLine({ line, isWritten, nextId, room, hasName = false, hrefOf, onTick, onMore }: RouteLineProps) {
  const { stops } = line;
  // One hidden stop is no reason for a button
  const isWhole = stops.length <= room + 1;
  const at = Math.max(0, stops.findIndex((stop) => stop.id === nextId));
  const start = isWhole ? 0 : Math.max(0, Math.min(at - 1, stops.length - room));
  const shown = isWhole ? stops : stops.slice(start, start + room);
  const hidden = stops.length - shown.length;
  const last = shown.length - (hidden > 0 ? 0 : 1);
  const cell = 'group relative flex w-full flex-col items-center rounded-lg text-center outline-none';
  const rail = (i: number) => <span aria-hidden className={`absolute top-3.5 h-2 ${i === 0 && start === 0 ? 'left-1/2' : '-left-px'} ${i === last && !hidden ? 'right-1/2' : 'right-0'}`} style={{ background: line.color }} />;

  return (
    <div className="flex items-start gap-5">
      {hasName && (
        <p className="w-[136px] shrink-0">
          <span className="flex h-9 items-center justify-center rounded-full px-3 font-display text-sm font-extrabold" style={{ background: line.color, color: NIGHT }}>{line.name}</span>
          <span className="mt-1 block text-center text-[13px] font-semibold text-brand-200">{percentText(progressOf(stops, isWritten))} complete</span>
        </p>
      )}
      <ol aria-label={line.name} className="flex min-w-0 flex-1">
        {shown.map((stop, i) => {
          const state = stopState(stop, isWritten);
          const isNext = stop.id === nextId;
          const { done, total } = stopProgress(stop, isWritten);
          const label = stopLabel(stop.name);
          const drawing = (
            <>
              <span className="flex h-9 items-center justify-center rounded-full group-focus-visible:ring-2 group-focus-visible:ring-white"><StopMark state={state} share={total > 0 ? done / total : 0} color={line.color} size={isNext ? 36 : 28} isNext={isNext} /></span>
              <span className={`mt-1.5 text-xs leading-[1.25] lg:text-[13px] ${isNext ? 'font-bold text-white' : 'font-medium text-brand-100 group-hover:text-white'}`}>{label.map((words) => <span key={words} className="block">{words}</span>)}</span>
              {!isWritten && total > 0 && <span className={`mt-0.5 text-[11px] tabular-nums lg:text-xs ${isNext ? 'text-white' : 'text-brand-200'}`}>{done}/{total}</span>}
            </>
          );
          const says = `${stop.name}: ${stop.answered > 0 ? stopNumbers(stop) : STATE_TEXT[state]}`;
          return (
            <li key={stop.id} className="relative min-w-0 flex-1">
              {rail(i)}
              {isWritten ? <button type="button" role="checkbox" aria-checked={stop.isTicked} aria-label={stop.name} onClick={() => onTick(stop)} className={cell}>{drawing}</button>
                : state === 'closed' ? <span role="img" aria-label={says} className={cell}>{drawing}</span>
                : <Link href={hrefOf(stop)} aria-label={says} title={says} className={cell}>{drawing}</Link>}
            </li>
          );
        })}
        {hidden > 0 && (
          <li className="relative min-w-0 flex-1">
            <span aria-hidden className="absolute -left-px right-1/2 top-3.5 h-2" style={{ background: line.color }} />
            <button type="button" onClick={() => onMore(line)} aria-label={`All ${stops.length} chapters of ${line.name}`} className={cell}>
              <span className="flex h-9 items-center"><span className="flex h-7 items-center rounded-full border-2 bg-[#17153d] px-2 text-xs font-bold text-white" style={{ borderColor: line.color }}>+{hidden}</span></span>
              <span className="mt-1.5 text-xs font-medium text-brand-100 group-hover:text-white lg:text-[13px]">more</span>
            </button>
          </li>
        )}
      </ol>
    </div>
  );
}
