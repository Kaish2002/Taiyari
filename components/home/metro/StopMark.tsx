import type { StopState } from '@/lib/metro/metroMap';

/** The dark blue behind the map. */
export const NIGHT = '#17153d';

export const STATE_TEXT: Record<StopState, string> = { closed: 'No questions yet', open: 'Not started', started: 'Started', done: 'Done' };

/** A station: empty, half full or ticked. Drawn inside an <svg>. */
export function StopMark({ x, y, r, state, color }: { x: number; y: number; r: number; state: StopState; color: string }) {
  const edge = r / 3.2;
  if (state === 'closed') return <circle cx={x} cy={y} r={r - 1} fill={NIGHT} stroke="#8b8aa6" strokeWidth={edge * 0.8} />;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={state === 'done' ? color : '#fff'} stroke={state === 'done' ? '#fff' : NIGHT} strokeWidth={edge} />
      {state === 'started' && <path d={`M${x} ${y - r + 1.6} A${r - 1.6} ${r - 1.6} 0 0 0 ${x} ${y + r - 1.6}Z`} fill={color} />}
      {state === 'done' && <path d={`M${x - r * 0.43} ${y + r * 0.03} l${r * 0.3} ${r * 0.3} l${r * 0.57} ${-r * 0.63}`} fill="none" stroke={NIGHT} strokeWidth={r * 0.25} strokeLinecap="round" strokeLinejoin="round" />}
    </g>
  );
}
