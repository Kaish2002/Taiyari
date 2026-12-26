'use client';

import { useState } from 'react';

interface Props {
  from: string;
  to: string;
  min: number;
  max: number;
  ticks: number[];
  sets: { name: string; rows: { category: string; from: number; to: number }[] }[];
}

/** Two dots for each category, joined by a line: the earlier cut-off and the later one. */
export function CutoffTrend({ from, to, min, max, ticks, sets }: Props) {
  const [active, setActive] = useState(0);
  const at = (value: number) => `${((value - min) / (max - min)) * 100}%`;

  return (
    <div>
      <div role="group" className="mb-4 inline-flex overflow-hidden rounded-lg border-[1.5px] border-[#0b3347] print:hidden">
        {sets.map((set, i) => (
          <button
            key={set.name}
            type="button"
            aria-pressed={i === active}
            onClick={() => setActive(i)}
            className={`min-h-[44px] px-5 text-[15px] font-semibold ${i === active ? 'bg-[#0b3347] text-white' : 'bg-white text-[#0b3347] hover:bg-[#eaf3f7]'}`}
          >
            {set.name}
          </button>
        ))}
      </div>
      <div className="mb-1 flex flex-col gap-1 text-sm text-slate-700 sm:flex-row sm:gap-6">
        <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-[#8fb8cc]" />{from}</span>
        <span className="flex items-center gap-2"><i className="h-3 w-3 rounded-full bg-[#0b4f6c]" />{to}</span>
      </div>
      <ul>
        {sets[active].rows.map((row) => (
          <li key={row.category} className="flex h-14 items-center" title={`${row.category}: ${row.from.toFixed(1)} → ${row.to.toFixed(1)}`}>
            <b className="w-11 shrink-0 text-[15px] sm:w-14">{row.category}</b>
            <span className="relative mx-3 h-full flex-1 border-b border-slate-200 text-sm tabular-nums">
              <i className="absolute top-[35px] h-0.5 bg-[#8fb8cc]" style={{ left: at(row.from), right: `calc(100% - ${at(row.to)})` }} />
              <i className="absolute top-[29px] h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-[#8fb8cc]" style={{ left: at(row.from) }} />
              <i className="absolute top-[29px] h-3.5 w-3.5 -translate-x-1/2 rounded-full border-2 border-white bg-[#0b4f6c]" style={{ left: at(row.to) }} />
              <span className="absolute top-1.5 -translate-x-1/2" style={{ left: at(row.from) }}>{row.from.toFixed(1)}</span>
              <b className="absolute top-1.5 -translate-x-1/2" style={{ left: at(row.to) }}>{row.to.toFixed(1)}</b>
            </span>
          </li>
        ))}
      </ul>
      <div aria-hidden className="flex h-7 items-center text-[13px] text-slate-500">
        <span className="w-11 shrink-0 sm:w-14" />
        <span className="relative mx-3 h-5 flex-1">
          {ticks.map((tick) => <span key={tick} className="absolute -translate-x-1/2" style={{ left: at(tick) }}>{tick}</span>)}
        </span>
      </div>
    </div>
  );
}
