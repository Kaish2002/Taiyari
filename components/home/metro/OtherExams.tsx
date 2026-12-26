import Link from 'next/link';
import { ChevronRight, Landmark, Scale, Stethoscope } from 'lucide-react';
import { LAUNCHED_HUBS } from '@/lib/exams/launchedExams';
import type { MetroResponse } from '@/lib/metro/response';

const LOOK = {
  ssc: { icon: Landmark, color: '#fb923c' },
  upsc: { icon: Scale, color: '#38bdf8' },
  neet: { icon: Stethoscope, color: '#34d399' },
};

/** The launched exams that are not on the map now. */
export function OtherExams({ exams }: { exams: MetroResponse['otherExams'] }) {
  return (
    <section aria-labelledby="exams-title" className="flex flex-col rounded-[18px] bg-white p-4 lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="exams-title" className="font-display text-xl font-extrabold tracking-tight lg:text-2xl">Explore other exams</h2>
        <Link href="/exams" className="-my-2 flex h-11 shrink-0 items-center text-sm font-bold text-brand-700 hover:text-brand-900">All <ChevronRight aria-hidden className="h-4 w-4" /></Link>
      </div>
      <ul className="mt-4 grid flex-1 grid-cols-2 gap-2.5">
        {exams.map(({ key, questions }) => {
          const hub = LAUNCHED_HUBS.find((h) => h.key === key)!;
          const { icon: Icon, color } = LOOK[key];
          return (
            <li key={key} className="flex">
              <Link href={hub.href} className="flex min-h-[116px] flex-1 flex-col justify-between gap-3 rounded-[14px] p-3.5 text-[#17153d] hover:brightness-95" style={{ background: color }}>
                <Icon aria-hidden className="h-7 w-7" />
                <span><span className="block font-display text-lg font-extrabold leading-tight">{hub.name}</span><span className="text-[13px] font-medium">{questions > 0 ? `${questions.toLocaleString('en-IN')} questions` : 'Questions coming soon'}</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
