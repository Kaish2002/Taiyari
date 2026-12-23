/* The round bubbles of an OMR answer sheet. They always stand beside the number or word they show. */

/** Ten bubbles, one filled for every 10%. */
export function AccuracyBubbles({ percent, isSmall = false }: { percent: number; isSmall?: boolean }) {
  const filled = Math.round(percent / 10);
  return (
    <span aria-hidden className={`flex ${isSmall ? 'gap-1' : 'gap-[5px]'}`}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={`${isSmall ? 'h-2.5 w-2.5' : 'h-3 w-3'} rounded-full border-[1.5px] ${i < filled ? 'tb-fill border-brand-700 bg-brand-700' : 'border-slate-400'}`} style={{ animationDelay: `${i * 45}ms` }} />
      ))}
    </span>
  );
}

const LETTERS = ['A', 'B', 'C', 'D'];

/** A, B, C and D of one question: the right one in green, the student's wrong one in red. */
export function AnswerBubbles({ chosen, correct }: { chosen: string | null; correct: string | null }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="sr-only">{chosen ? `You marked ${chosen}.` : 'You left it out.'} {correct && `The right answer is ${correct}.`}</span>
      {LETTERS.map((letter) => (
        <span
          key={letter}
          aria-hidden
          className={`flex h-6 w-6 items-center justify-center rounded-full border-[1.5px] text-xs font-bold leading-none ${
            letter === correct ? 'border-emerald-700 bg-emerald-700 text-white' : letter === chosen ? 'border-rose-700 text-rose-700 line-through decoration-2' : 'border-slate-300 text-slate-500'
          }`}
        >
          {letter}
        </span>
      ))}
    </span>
  );
}
