import type { StopState } from '@/lib/metro/metroMap';

/** The dark blue behind the map. */
export const NIGHT = '#17153d';

export const STATE_TEXT: Record<StopState, string> = { closed: 'No questions yet', open: 'Not started', started: 'Started', done: 'Done' };

/** Less than this is hard to see, so one answer already shows. */
const LEAST = 0.07;

interface StopMarkProps {
  state: StopState;
  /** How much of the chapter is done, from 0 to 1. */
  share: number;
  color: string;
  size: number;
  /** A white edge around it, for the next stop. */
  isNext?: boolean;
}

/** A station that fills up clockwise with the questions of its chapter. */
export function StopMark({ state, share, color, size, isNext = false }: StopMarkProps) {
  const filled = state === 'started' ? Math.min(0.97, Math.max(LEAST, share)) : 0;
  const angle = filled * 2 * Math.PI;
  const r = 12.5;
  const edge = isNext ? '#fff' : NIGHT;
  return (
    <svg aria-hidden viewBox="0 0 32 32" width={size} height={size} className="relative block shrink-0">
      {state === 'closed' ? <circle cx={16} cy={16} r={12} fill={NIGHT} stroke="#8b8aa6" strokeWidth={3} /> : (
        <>
          <circle cx={16} cy={16} r={14} fill={state === 'done' ? color : '#fff'} stroke={state === 'done' ? '#fff' : edge} strokeWidth={isNext ? 2.5 : 4} />
          {filled > 0 && <path d={`M16 16 V${16 - r} A${r} ${r} 0 ${filled > 0.5 ? 1 : 0} 1 ${16 + r * Math.sin(angle)} ${16 - r * Math.cos(angle)}Z`} fill={color} />}
          {state === 'done' && <path d="M10 16.5 l4 4 l8 -8.5" fill="none" stroke={NIGHT} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />}
        </>
      )}
    </svg>
  );
}
