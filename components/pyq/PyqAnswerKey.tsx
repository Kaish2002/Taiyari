import Link from 'next/link';
import { KeyRound, PlayCircle } from 'lucide-react';
import type { AttemptQuestion } from '@/lib/pyq/attempt';

interface PyqAnswerKeyProps {
  title: string;
  examName: string;
  questions: AttemptQuestion[];
  official: boolean;
  attemptHref: string;
}

/** Compact question → correct option grid shown under a paper. */
export function PyqAnswerKey({ title, examName, questions, official, attemptHref }: PyqAnswerKeyProps) {
  const keyed = questions.filter((q) => q.correct);
  if (keyed.length === 0) return null;

  return (
    <section id="answer-key" className="scroll-mt-28 bg-slate-100/80 px-4 pb-16 sm:px-6 lg:px-8 print:hidden">
      <div className="mx-auto max-w-[210mm] rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <KeyRound className="h-3.5 w-3.5" /> {official ? 'Official answer key' : 'Answer key'}
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-slate-900">{title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {examName} · {keyed.length} of {questions.length} questions keyed
            </p>
          </div>
          <Link
            href={attemptHref}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-brand-700"
          >
            <PlayCircle className="h-4 w-4" /> Attempt live first
          </Link>
        </div>

        <ol className="mt-6 grid grid-cols-4 gap-2 sm:grid-cols-8 md:grid-cols-10">
          {questions.map((q) => (
            <li
              key={q.id}
              className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-2 text-xs ring-1 ring-slate-200"
              title={q.correct ? q.options.find((o) => o.key === q.correct)?.text : 'Not keyed'}
            >
              <span className="font-semibold text-slate-500">{q.number}</span>
              <span className={`font-display font-extrabold ${q.correct ? 'text-emerald-700' : 'text-slate-300'}`}>
                {q.correct ?? '—'}
              </span>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
