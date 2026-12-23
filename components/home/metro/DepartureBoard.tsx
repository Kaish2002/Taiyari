import localFont from 'next/font/local';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { dateParts } from '@/components/live-forms/liveFormUi';
import { formatVacanciesDisplay, getLiveFormLifecycleStatus } from '@/lib/live-forms/liveFormsService';
import type { LiveForm } from '@/lib/types';

// The dotted letters of a station display, used nowhere else
const led = localFont({ src: '../../../app/fonts/Doto-latin.woff2', weight: '900', display: 'swap', preload: false });

const ROWS_ON_PHONES = 4;

/** Government forms that close next, like the departures of a station. */
export function DepartureBoard({ forms, rows }: { forms: LiveForm[]; rows: number }) {
  return (
    <section aria-labelledby="departures-title" className="overflow-hidden rounded-[18px] bg-[#0c0b16] p-4 lg:p-6">
      <div className="flex items-center justify-between gap-3 text-white">
        <h2 id="departures-title" className="font-display text-xl font-extrabold tracking-tight lg:text-2xl"><span className="hidden sm:inline">Departures: forms</span><span className="sm:hidden">Forms</span> closing next</h2>
        <Link href="/live-forms" className="-my-2 flex h-11 shrink-0 items-center text-sm font-bold text-brand-200 hover:text-white">All {forms.length} <ChevronRight aria-hidden className="h-4 w-4" /></Link>
      </div>
      <ul className={`${led.className} mt-3 divide-y divide-white/15 border-t border-white/15 uppercase text-saffron-400 lg:mt-4`}>
        {forms.slice(0, rows).map((form, i) => {
          const date = dateParts(form.application_last_date);
          const days = getLiveFormLifecycleStatus(form).daysRemaining;
          const posts = formatVacanciesDisplay(form.vacancies).count;
          return (
            <li key={form.id} className={i >= ROWS_ON_PHONES ? 'max-lg:hidden' : ''}>
              <Link href={`/live-forms/${form.slug}`} className="group flex flex-wrap items-center gap-x-4 py-2.5 text-base leading-snug lg:flex-nowrap lg:gap-x-5 lg:py-3 lg:text-lg">
                <span className="order-2 whitespace-nowrap lg:order-1 lg:w-[72px]">{date?.day} {date?.month}</span>
                <span className="order-1 w-full text-lg text-white group-hover:underline lg:order-2 lg:line-clamp-2 lg:w-auto lg:flex-1">{form.title.replace(/\s+20\d\d$/, '')}</span>
                <span className="order-3 whitespace-nowrap text-right lg:w-[128px]">{posts ? `${posts.toLocaleString('en-IN')} ${posts === 1 ? 'post' : 'posts'}` : ''}</span>
                <span className={`order-4 ml-auto whitespace-nowrap text-right lg:ml-0 lg:w-[96px] ${days === 0 ? 'text-rose-400' : ''}`}>{days === 0 ? 'Last day' : days === 1 ? '1 day' : `${days} days`}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
