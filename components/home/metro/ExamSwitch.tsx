'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Pencil } from 'lucide-react';
import { EXAM_CHOICES } from '@/lib/onboarding/questions';

interface ExamSwitchProps {
  /** The exam on the map now, as written there, and its choice. */
  examName: string;
  current: string;
  /** Exams on the student's card. */
  own: string[];
  onChoose: (choice: string) => void;
  onEditCard: () => void;
}

/** Changes the map to another exam. The exams on the student's card stay as they are. */
export function ExamSwitch({ examName, current, own, onChoose, onEditCard }: ExamSwitchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onTap = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setIsOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsOpen(false); };
    document.addEventListener('pointerdown', onTap);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onTap); document.removeEventListener('keydown', onKey); };
  }, [isOpen]);

  const row = 'flex h-12 w-full items-center gap-3 px-4 text-left text-[15px] font-bold hover:bg-brand-50';
  return (
    <div ref={box} className="relative">
      <button type="button" aria-expanded={isOpen} aria-label={`${examName}. Change the exam`} onClick={() => setIsOpen(!isOpen)} className="flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/10 px-3.5 text-[13px] font-bold text-white hover:bg-white/20 lg:text-sm">
        {examName} <ArrowLeftRight aria-hidden className="h-3.5 w-3.5" />
      </button>
      {isOpen && (
        <div className="absolute right-0 top-11 z-30 w-60 overflow-hidden rounded-2xl bg-white py-1.5 text-slate-900 shadow-2xl shadow-black/40 sm:left-0 sm:right-auto">
          {EXAM_CHOICES.map(({ value, label }) => (
            <button key={value} type="button" aria-current={value === current} onClick={() => { onChoose(value); setIsOpen(false); }} className={row}>
              <span className="flex-1">{label}{own.includes(value) && <span className="ml-2 text-[13px] font-medium text-slate-600">On your card</span>}</span>
              {value === current && <Check aria-hidden strokeWidth={3} className="h-4 w-4 text-brand-600" />}
            </button>
          ))}
          <button type="button" onClick={() => { onEditCard(); setIsOpen(false); }} className={`${row} mt-1 border-t border-slate-200 text-brand-700`}><Pencil aria-hidden className="h-4 w-4" /> Edit my exams</button>
        </div>
      )}
    </div>
  );
}
