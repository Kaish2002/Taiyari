import localFont from 'next/font/local';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { stopNumbers, type Stop } from '@/lib/metro/metroMap';
import type { CurrentAffairsItem } from '@/lib/types';
import { dayText } from './goal';
import { getIndianTodayDateString } from '@/lib/utils/deadlineHelper';

// The letters of a newspaper
const paper = localFont({ src: '../../../app/fonts/Fraunces-latin.woff2', weight: '400 900', display: 'swap', preload: false });

interface NewsPageProps {
  /** Published articles, the newest first. */
  articles: CurrentAffairsItem[];
  /** The chapter on current events with its questions, when the exam has one. */
  chapter: Stop | null;
  hrefOf: (stop: Stop) => string;
}

/** Current affairs as the front page of a newspaper. Before the first article, its questions are the lead. */
export function NewsPage({ articles, chapter, hrefOf }: NewsPageProps) {
  const practice = chapter && chapter.questions > 0 ? chapter : null;
  const [lead, ...rest] = articles;
  if (!lead && !practice) return null;
  const others = rest.slice(0, 4);
  const button = 'inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 font-bold text-white hover:bg-slate-800';
  const solved = practice && (practice.answered > 0 ? stopNumbers(practice) : 'None solved yet');

  return (
    <section aria-labelledby="news-title" className="rounded-[18px] bg-[#f6f6f3] p-4 text-slate-950 lg:p-8">
      <header className="border-b-[3px] border-double border-slate-950 pb-3 text-center">
        <h2 id="news-title" className={`${paper.className} text-[34px] font-black leading-none tracking-tight lg:text-[56px]`}>Current Affairs</h2>
        <p className="mt-3 flex items-center justify-between border-t border-slate-950 pt-2 text-[13px] font-medium lg:text-sm">
          <span>{dayText(getIndianTodayDateString())}</span>
          {lead ? <Link href="/current-affairs" className="-my-3 flex h-11 items-center font-bold hover:underline">All news <ChevronRight aria-hidden className="h-4 w-4" /></Link> : <span>Daily news notes coming soon</span>}
        </p>
      </header>

      {lead ? (
        <div className={`grid gap-6 pt-5 lg:gap-8 lg:pt-7 ${others.length > 0 ? 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]' : ''}`}>
          <Link href={`/current-affairs/${lead.slug}`} className="group block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {lead.thumbnail_url && <img src={lead.thumbnail_url} alt="" loading="lazy" className="mb-4 aspect-[16/9] w-full object-cover" />}
            <p className="text-[13px] font-bold text-rose-700">{lead.category}</p>
            <h3 className={`${paper.className} mt-1.5 text-pretty text-[26px] font-bold leading-[1.15] tracking-tight group-hover:underline lg:text-[38px]`}>{lead.title}</h3>
            {lead.summary && <p className="mt-3 line-clamp-4 text-[15px] leading-relaxed text-slate-700 lg:text-base">{lead.summary}</p>}
          </Link>
          {others.length > 0 && (
            <ul className="divide-y divide-slate-300 border-t border-slate-300 lg:border-l lg:border-t-0 lg:pl-8">
              {others.map((article) => (
                <li key={article.id} className="py-4 lg:first:pt-0">
                  <Link href={`/current-affairs/${article.slug}`} className="group block">
                    <span className="block text-[13px] font-bold text-rose-700">{article.category}</span>
                    <span className={`${paper.className} mt-1 line-clamp-3 text-lg font-bold leading-snug group-hover:underline lg:text-xl`}>{article.title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : practice && (
        <div className="flex flex-col gap-5 pt-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:pt-7">
          <div>
            <h3 className={`${paper.className} max-w-3xl text-balance text-[26px] font-bold leading-[1.15] tracking-tight lg:text-[38px]`}>{practice.questions.toLocaleString('en-IN')} current events questions to practise</h3>
            <p className="mt-3 text-[15px] tabular-nums text-slate-700 lg:text-base">{solved}</p>
          </div>
          <Link href={hrefOf(practice)} className={button}>{practice.answered > 0 ? 'Continue' : 'Start practising'} <ArrowRight aria-hidden className="h-5 w-5" /></Link>
        </div>
      )}

      {lead && practice && (
        <div className="mt-5 flex items-center justify-between gap-4 border-t border-slate-950 pt-4 lg:mt-7">
          <p className="text-sm leading-snug lg:text-base"><b className="block">{practice.questions.toLocaleString('en-IN')} current events questions</b><span className="tabular-nums text-slate-700">{solved}</span></p>
          <Link href={hrefOf(practice)} className={button}>Practise</Link>
        </div>
      )}
    </section>
  );
}
