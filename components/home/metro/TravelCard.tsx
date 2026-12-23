import { Nfc } from 'lucide-react';
import { percentOf, studyTime } from '@/lib/dashboard/results';
import type { MetroMap } from '@/lib/metro/metroMap';

interface TravelCardProps {
  name: string;
  examName: string;
  /** Null while the numbers are loading, or when they could not be loaded. */
  map: MetroMap | null;
  isLoading: boolean;
  done: number;
  total: number;
}

/** What the student has done for this exam, like the card for a metro. */
export function TravelCard({ name, examName, map, isLoading, done, total }: TravelCardProps) {
  const facts = [
    { value: map?.answered.toLocaleString('en-IN'), label: 'solved' },
    { value: map && (map.answered > 0 ? `${percentOf(map.right, map.answered)}%` : '0%'), label: 'right' },
    { value: map && studyTime(map.seconds), label: 'time spent' },
    { value: map && `${done} of ${total}`, label: 'chapters' },
  ];
  return (
    <section aria-label={`Your numbers for ${examName}`} className="relative overflow-hidden rounded-[18px] bg-gradient-to-br from-brand-500 via-brand-600 to-violet-700 p-4 text-white shadow-2xl shadow-black/30 sm:p-5">
      <span aria-hidden className="absolute -bottom-16 -right-10 h-48 w-48 rounded-full border-[26px] border-white/10" />
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-brand-100">Travel card, {examName}</p>
          <p className="mt-0.5 truncate font-display text-xl font-extrabold">{name}</p>
        </div>
        <Nfc aria-hidden className="h-7 w-7 shrink-0 rotate-90 text-white/80" />
      </div>
      <dl className="relative mt-5 flex justify-between gap-2">
        {facts.map((fact) => (
          <div key={fact.label} className="flex flex-col-reverse">
            <dt className="mt-1.5 text-[13px] leading-tight text-brand-100">{fact.label}</dt>
            <dd className="whitespace-nowrap font-display text-xl font-extrabold leading-none sm:text-[23px]">{fact.value ?? (isLoading ? <span className="block h-5 w-10 animate-pulse rounded bg-white/25" /> : '–')}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
