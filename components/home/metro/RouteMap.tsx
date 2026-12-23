'use client';

import { useState, type CSSProperties } from 'react';
import Link from 'next/link';
import type { ExamStop } from '@/lib/exams/nextExams';
import { GOAL_RADIUS, labelWidth, layoutStage, WIDTH, type PlacedLine, type PlacedStop } from '@/lib/metro/layout';
import { stopNumbers, stopState, type Stage, type Stop } from '@/lib/metro/metroMap';
import { dayText, daysLeftText } from './goal';
import { NIGHT, STATE_TEXT, StopMark } from './StopMark';

interface RouteMapProps {
  stage: Stage;
  nextId: string | null;
  goal: ExamStop;
  /** The stages after this one, such as Mains and the interview. */
  later: ExamStop[];
  /** Name of the exam under the last stop, when the goal is the exam itself. */
  examName: string | null;
  /** Where the mock tests of the exam are. Null while there are none. */
  mocksHref: string | null;
  hrefOf: (stop: Stop) => string;
  onTick: (stop: Stop) => void;
}

/** The whole route on a wide screen. Every chapter is a link to its practice. */
export function RouteMap({ stage, nextId, goal, later, examName, mocksHref, hrefOf, onTick }: RouteMapProps) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const map = layoutStage(stage, nextId, later.length, examName !== null);
  const { middle, reach, goalX, interchangeX } = map;
  const active = map.lines.flatMap((line) => line.stops.map((placed) => ({ line, placed }))).find(({ placed }) => placed.stop.id === activeId);

  const station = ({ line, y }: PlacedLine, placed: PlacedStop) => {
    const { stop, x, isSmall, label, isLabelBelow } = placed;
    const state = stopState(stop, stage.isWritten);
    const isNext = stop.id === nextId;
    const says = `${stop.name}: ${stop.answered > 0 ? stopNumbers(stop) : STATE_TEXT[state]}`;
    const hover = { onPointerEnter: () => setActiveId(stop.id), onPointerLeave: () => setActiveId(null), onFocus: () => setActiveId(stop.id), onBlur: () => setActiveId(null) };
    const tagWidth = labelWidth(label, true);
    const drawing = (
      <>
        {/* Room to hit the stop with a mouse */}
        <rect x={x - (isSmall ? 10 : 24)} y={y - 24} width={isSmall ? 20 : 48} height={48} fill="transparent" />
        {isNext && <circle cx={x} cy={y} r={24} fill={line.color} opacity={0.3} />}
        <circle className="opacity-0 group-hover:opacity-40 group-focus-visible:opacity-100" cx={x} cy={y} r={isSmall ? 12 : isNext ? 22 : 17} fill="none" stroke="#fff" strokeWidth={3} />
        <StopMark x={x} y={y} r={isNext ? 15 : isSmall ? 7 : 10.5} state={state} color={line.color} />
        {isNext && (
          <>
            <path d={`M${x - 8} ${y - 34} h16 l-8 9z`} fill="#fff" />
            <rect x={x - tagWidth / 2} y={y - 34 - label.length * 16 - 10} width={tagWidth} height={label.length * 16 + 11} rx={9} fill="#fff" />
          </>
        )}
        {label.map((words, i) => (
          <text
            key={words}
            x={x}
            y={isNext ? y - 40 - (label.length - 1 - i) * 16 : isLabelBelow ? y + 32 + i * 15 : y - 22 - (label.length - 1 - i) * 15}
            textAnchor="middle"
            fontSize={isNext ? 14 : 12.5}
            fontWeight={isNext ? 800 : 600}
            fill={isNext ? NIGHT : '#fff'}
            fillOpacity={state === 'closed' && !isNext ? 0.75 : 1}
          >
            {words}
          </text>
        ))}
      </>
    );
    if (stage.isWritten) {
      return (
        <g key={stop.id} role="checkbox" aria-checked={stop.isTicked} aria-label={stop.name} tabIndex={0} onClick={() => onTick(stop)} onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); onTick(stop); } }} className="group cursor-pointer outline-none" {...hover}>{drawing}</g>
      );
    }
    if (state === 'closed') return <g key={stop.id} role="img" aria-label={says} className="group" {...hover}>{drawing}</g>;
    return <Link key={stop.id} href={hrefOf(stop)} aria-label={says} className="group outline-none" {...hover}>{drawing}</Link>;
  };

  const bar = (x: number, name: string, isClosed = false) => (
    <>
      <rect x={x - 16} y={middle - reach} width={32} height={reach * 2} rx={16} fill={isClosed ? '#8b8aa6' : '#fff'} />
      <rect x={x - 9} y={middle - reach + 7} width={18} height={reach * 2 - 14} rx={9} fill={NIGHT} />
      <text x={x} y={middle + reach + 24} fill="#fff" fontSize={14} fontWeight={700} textAnchor="middle">{name}</text>
      {isClosed && <text x={x} y={middle + reach + 42} fill="#c7d2fe" fontSize={12.5} textAnchor="middle">Not open yet</text>}
    </>
  );

  const nextPlace = map.lines.flatMap((line) => line.stops.map((placed) => ({ line, placed }))).find(({ placed }) => placed.stop.id === nextId);
  const underGoal = [goal.date ? dayText(goal.date) : examName ?? goal.note, goal.date ? daysLeftText(goal.date) : examName ? goal.note : null].filter(Boolean) as string[];

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${WIDTH} ${map.height}`} className="block w-full overflow-visible" role="group" aria-label="Your route, chapter by chapter">
        {map.lines.map(({ line, path }) => <path key={line.id} d={path} fill="none" stroke={line.color} strokeWidth={11} />)}
        {map.laterX.length > 0 && <path d={`M${goalX + 74} ${middle} H${map.laterX[map.laterX.length - 1]}`} stroke="#c7d2fe" strokeWidth={6} strokeDasharray="1 13" strokeLinecap="round" fill="none" />}
        {bar(52, 'Today')}
        {interchangeX !== null && (mocksHref ? (
          <Link href={mocksHref} className="group outline-none">
            <rect x={interchangeX - 40} y={middle - reach} width={80} height={reach * 2 + 32} fill="transparent" />
            {bar(interchangeX, 'Mock tests')}
            <rect className="opacity-0 group-hover:opacity-40 group-focus-visible:opacity-100" x={interchangeX - 22} y={middle - reach - 6} width={44} height={reach * 2 + 12} rx={22} fill="none" stroke="#fff" strokeWidth={3} />
          </Link>
        ) : bar(interchangeX, 'Mock tests', true))}

        {map.lines.map(({ line, y, pill }) => (
          <g key={line.id}>
            <rect x={pill.x} y={y - 15} width={pill.width} height={30} rx={15} fill={line.color} />
            <text x={pill.x + pill.width / 2} y={y + 5.5} textAnchor="middle" fontSize={15} fontWeight={800} fill={NIGHT} className="font-display">{line.name}</text>
          </g>
        ))}
        {nextPlace && (
          // The train drives in from the start of its line and waits before the next stop
          <g key={`train to ${nextId}`} aria-hidden className="tb-train" style={{ '--from': `${nextPlace.line.pill.x + nextPlace.line.pill.width - nextPlace.placed.x + 64}px` } as CSSProperties}>
            <rect x={nextPlace.placed.x - 60} y={nextPlace.line.y - 9} width={28} height={18} rx={6} fill="#fff" />
            <rect x={nextPlace.placed.x - 56} y={nextPlace.line.y - 5} width={8} height={6} rx={1.5} fill={NIGHT} />
            <rect x={nextPlace.placed.x - 45} y={nextPlace.line.y - 5} width={8} height={6} rx={1.5} fill={NIGHT} />
          </g>
        )}
        {/* The next stop comes last, so its name lies on top */}
        {map.lines.flatMap((line) => line.stops.filter((placed) => placed.stop.id !== nextId).map((placed) => station(line, placed)))}
        {nextPlace && station(nextPlace.line, nextPlace.placed)}

        <circle cx={goalX} cy={middle} r={GOAL_RADIUS} fill="#fff" />
        <circle cx={goalX} cy={middle} r={GOAL_RADIUS - 9} fill={NIGHT} />
        {goal.name.split(' ').length === 2 && examName ? goal.name.split(' ').map((word, i) => <text key={word} x={goalX} y={middle - 5 + i * 25} fill="#fff" fontSize={22} fontWeight={800} textAnchor="middle" className="font-display">{word}</text>)
          : <text x={goalX} y={middle + 7.5} fill="#fff" fontSize={23} fontWeight={800} textAnchor="middle" className="font-display">{goal.name}</text>}
        {underGoal.map((text, i) => <text key={text} x={goalX} y={middle + 92 + i * 20} fill={i === 0 ? '#fff' : goal.date ? '#fbbf24' : '#c7d2fe'} fontSize={i === 0 ? 15 : 13.5} fontWeight={i === 0 ? 800 : 700} textAnchor="middle" className={i === 0 ? 'font-display' : ''}>{text}</text>)}
        {later.map((stop, i) => (
          <g key={stop.name}>
            <circle cx={map.laterX[i]} cy={middle} r={17} fill={NIGHT} stroke="#c7d2fe" strokeWidth={5} />
            <text x={map.laterX[i]} y={middle + 46} fill="#fff" fontSize={15} fontWeight={800} textAnchor="middle" className="font-display">{stop.name}</text>
            <text x={map.laterX[i]} y={middle + 64} fill="#c7d2fe" fontSize={12.5} textAnchor="middle">{stop.date ? `From ${dayText(stop.date, false)}` : stop.note}</text>
          </g>
        ))}
      </svg>

      {active && (
        <div aria-hidden className="pointer-events-none absolute z-20 w-max max-w-[280px] -translate-x-1/2 -translate-y-full rounded-xl bg-white px-4 py-2.5 text-center text-slate-900 shadow-2xl shadow-black/40" style={{ left: `${(active.placed.x / WIDTH) * 100}%`, top: `${((active.line.y - 20) / map.height) * 100}%` }}>
          <p className="font-display text-[15px] font-extrabold leading-tight">{active.placed.stop.name}</p>
          <p className="mt-1 text-[13px] font-semibold text-slate-600">{active.placed.stop.answered > 0 ? stopNumbers(active.placed.stop) : stage.isWritten ? (active.placed.stop.isTicked ? 'Done. Click to take the tick off' : 'Click when you have finished it') : STATE_TEXT[stopState(active.placed.stop)]}</p>
        </div>
      )}
    </div>
  );
}
