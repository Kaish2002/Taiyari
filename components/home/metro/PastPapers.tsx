import Link from 'next/link';
import { Check, ChevronRight } from 'lucide-react';
import type { MetroResponse } from '@/lib/metro/response';

type Paper = MetroResponse['papers'][number];

/** What tells the papers of one year apart. */
const paperName = ({ title }: Paper) => (/csat/i.test(title) ? 'CSAT' : /\bgs\b|general studies/i.test(title) ? 'GS paper' : /re-?exam/i.test(title) ? 'Re-exam' : 'Full paper');
const ORDER = ['GS paper', 'Full paper', 'CSAT', 'Re-exam'];

/** The newest past papers, a row for each year, with what the student has solved of them. */
export function PastPapers({ papers, count, allHref }: { papers: Paper[]; count: number; allHref: string }) {
  const years = Array.from(new Set(papers.map((paper) => paper.year)));
  return (
    <section aria-labelledby="papers-title" className="rounded-[18px] bg-white p-4 lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="papers-title" className="font-display text-xl font-extrabold tracking-tight lg:text-2xl">Past papers</h2>
        <Link href={allHref} className="-my-2 flex h-11 shrink-0 items-center text-sm font-bold text-brand-700 hover:text-brand-900">All {count} <ChevronRight aria-hidden className="h-4 w-4" /></Link>
      </div>
      <ul className="mt-4 space-y-2.5">
        {years.map((year) => (
          <li key={year} className="flex items-center gap-2.5">
            <span className="w-12 shrink-0 font-display text-lg font-extrabold tabular-nums">{year}</span>
            {papers.filter((paper) => paper.year === year).sort((a, b) => ORDER.indexOf(paperName(a)) - ORDER.indexOf(paperName(b))).map((paper) => {
              const isDone = paper.questions > 0 && paper.solved >= paper.questions;
              return (
                <Link key={paper.slug} href={`/pyqs/${paper.slug}`} title={paper.title} className={`relative flex min-h-[58px] min-w-0 flex-1 flex-col justify-center overflow-hidden rounded-xl px-3 pb-3 pt-1.5 ${paperName(paper) === 'CSAT' || paperName(paper) === 'Re-exam' ? 'bg-saffron-100 hover:bg-saffron-200' : 'bg-sky-100 hover:bg-sky-200'}`}>
                  <span className="flex items-center gap-1 text-sm font-bold text-brand-950">{paperName(paper)}{isDone && <Check aria-hidden strokeWidth={3} className="h-3.5 w-3.5 text-emerald-700" />}</span>
                  {paper.questions > 0 && <span className="text-xs tabular-nums text-slate-700">{Math.min(paper.solved, paper.questions)} of {paper.questions} solved</span>}
                  {paper.questions > 0 && <span aria-hidden className="absolute inset-x-3 bottom-1.5 h-1 overflow-hidden rounded-full bg-white">{paper.solved > 0 && <span className="block h-full rounded-full bg-brand-600" style={{ width: `${Math.max(4, Math.min(100, (paper.solved / paper.questions) * 100))}%` }} />}</span>}
                </Link>
              );
            })}
          </li>
        ))}
      </ul>
    </section>
  );
}
