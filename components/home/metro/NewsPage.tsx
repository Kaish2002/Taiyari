import localFont from 'next/font/local';
import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import type { CurrentAffairsItem } from '@/lib/types';
import { dayText } from './goal';
import { getIndianTodayDateString } from '@/lib/utils/deadlineHelper';

// The letters of a newspaper
const paper = localFont({ src: '../../../app/fonts/Fraunces-latin.woff2', weight: '400 900', display: 'swap', preload: false });

interface NewsPageProps {
  /** Published articles, the newest first. */
  articles: CurrentAffairsItem[];
  /** Whether the exam asks about current affairs. Its section then shows before the first article too. */
  isAsked: boolean;
}

/** Current affairs as the front page of a newspaper. Everything on it opens the current affairs section. */
export function NewsPage({ articles, isAsked }: NewsPageProps) {
  const [lead, ...rest] = articles;
  if (!lead && !isAsked) return null;
  const others = rest.slice(0, 4);

  return (
    <section aria-labelledby="news-title" className="rounded-[18px] bg-[#f6f6f3] p-4 text-slate-950 lg:p-8">
      <header className="border-b-[3px] border-double border-slate-950 pb-3 text-center">
        <h2 id="news-title" className={`${paper.className} text-[34px] font-black leading-none tracking-tight lg:text-[56px]`}>Current Affairs</h2>
        <p className="mt-3 flex items-center justify-between border-t border-slate-950 pt-2 text-[13px] font-medium lg:text-sm">
          <span>{dayText(getIndianTodayDateString())}</span>
          {lead ? <Link href="/current-affairs" className="-my-3 flex h-11 items-center font-bold hover:underline">All news <ChevronRight aria-hidden className="h-4 w-4" /></Link> : <span>Coming soon</span>}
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
      ) : (
        <Link href="/current-affairs" className="group flex flex-col gap-5 pt-5 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:pt-7">
          <span>
            <span className={`${paper.className} block max-w-3xl text-balance text-[26px] font-bold leading-[1.15] tracking-tight lg:text-[38px]`}>Daily news notes are on the way</span>
            <span className="mt-3 block text-[15px] text-slate-700 lg:text-base">See what the section will bring for your exam.</span>
          </span>
          <span className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-lg bg-slate-950 px-5 font-bold text-white group-hover:bg-slate-800">Open current affairs <ArrowRight aria-hidden className="h-5 w-5" /></span>
        </Link>
      )}
    </section>
  );
}
