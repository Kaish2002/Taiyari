'use client';

import React, { useLayoutEffect, useRef, useState } from 'react';

interface RankInputProps {
  label: string;
  /** The place that the form has now, counted from 1. */
  place: number;
  total: number;
  /** False when the place only follows from the last date. */
  isSet?: boolean;
  onMove: (place: number) => void;
  /** Called when the admin empties the box. Without it, an empty box brings the old number back. */
  onClear?: () => void;
}

/** The place of a form as a number to type over. Enter or leaving the box moves the form, Escape stops. */
export function RankInput({ label, place, total, isSet = true, onMove, onClear }: RankInputProps) {
  const [text, setText] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const hasMoved = useRef(false);

  // The row jumps to its new place. The cursor stays in its box, but the page does not scroll along.
  useLayoutEffect(() => {
    if (hasMoved.current) box.current?.focus({ preventScroll: true });
    hasMoved.current = false;
  }, [place]);

  const commit = (isStaying: boolean) => {
    if (text === null) return;
    setText(null);
    if (text === '') {
      if (isSet) onClear?.();
      return;
    }
    const wanted = Math.min(Math.max(Number(text), 1), total);
    if (wanted === place && isSet) return;
    hasMoved.current = isStaying;
    onMove(wanted);
  };

  return (
    <input
      ref={box}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      maxLength={3}
      aria-label={label}
      title={isSet ? 'Type a new number' : 'Follows the last date. Type a number to give it a place'}
      value={text ?? String(place)}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setText(e.target.value.replace(/\D/g, ''))}
      onKeyDown={(e) => {
        if (e.key === 'Enter') commit(true);
        if (e.key === 'Escape') setText(null);
      }}
      onBlur={() => commit(false)}
      className={`h-9 w-12 shrink-0 rounded-lg border text-center text-base font-bold tabular-nums transition-colors hover:border-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15 sm:text-sm ${isSet ? 'border-brand-300 bg-brand-50 text-brand-700' : 'border-slate-300 bg-white text-slate-500'}`}
    />
  );
}
