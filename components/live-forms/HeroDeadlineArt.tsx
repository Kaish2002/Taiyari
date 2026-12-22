import type { LiveFormLifecycleInfo } from '@/lib/live-forms/liveFormsService';
import { dateParts, type CategoryLook } from './liveFormUi';

/**
 * Hero picture made from the form itself: a tear-off calendar page with the date that matters now,
 * a notice sheet behind it and a rubber stamp with the status. The same facts are written as text
 * next to it, so it is hidden from screen readers.
 */
export function HeroDeadlineArt({ startDate, lastDate, status, look }: {
  startDate?: string | null;
  lastDate?: string | null;
  status: LiveFormLifecycleInfo;
  look: CategoryLook;
}) {
  const value = status.isUpcoming ? startDate : lastDate;
  const parts = dateParts(value);
  if (!parts) return null;

  const [y, m, d] = String(value).slice(0, 10).split('-').map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' });
  const Icon = look.icon;

  const tone = status.isUrgent
    ? { strip: 'bg-rose-500', stamp: 'text-rose-500 border-rose-500', word: 'Closing soon' }
    : status.isUpcoming
      ? { strip: 'bg-sky-600', stamp: 'text-sky-600 border-sky-600', word: 'Opening soon' }
      : status.isOpen
        ? { strip: 'bg-emerald-600', stamp: 'text-emerald-600 border-emerald-600', word: 'Open' }
        : { strip: 'bg-slate-600', stamp: 'text-slate-500 border-slate-500', word: status.isCorrectionWindow ? 'Corrections' : 'Closed' };

  return (
    <div aria-hidden="true" className="relative hidden h-60 w-72 shrink-0 select-none lg:block">
      {/* Notice sheet */}
      <div className="absolute left-0 top-3 h-52 w-40 -rotate-[10deg] rounded-xl bg-gradient-to-b from-white/20 to-white/5 p-4 ring-1 ring-white/20">
        <span className={`mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br ${look.tile} text-white`}><Icon className="h-4 w-4" /></span>
        <div className="mx-auto mt-2.5 h-1.5 w-20 rounded-full bg-white/50" />
        <div className="mt-4 space-y-2">
          {['w-full', 'w-11/12', 'w-full', 'w-4/5', 'w-full', 'w-3/5'].map((w, i) => <div key={i} className={`h-1 rounded-full bg-white/25 ${w}`} />)}
        </div>
      </div>

      {/* Calendar page */}
      <div className="absolute right-4 top-1 w-44 rotate-[4deg]">
        <div className="absolute -top-2 left-0 right-0 z-10 flex justify-center gap-16">
          <span className="h-5 w-2 rounded-full bg-slate-300 shadow ring-1 ring-slate-400/40" />
          <span className="h-5 w-2 rounded-full bg-slate-300 shadow ring-1 ring-slate-400/40" />
        </div>
        {/* The pages underneath */}
        <div className="absolute inset-x-1.5 -bottom-2 h-8 rounded-b-2xl bg-white/50" />
        <div className="absolute inset-x-1 -bottom-1 h-8 rounded-b-2xl bg-white/75" />
        <div className="relative overflow-hidden rounded-2xl bg-white text-center shadow-2xl shadow-black/40">
          <div className={`${tone.strip} px-3 pb-2 pt-4 text-white`}>
            <p className="font-display text-lg font-extrabold leading-tight">{parts.month} {parts.year}</p>
          </div>
          <p className="px-3 pt-2 text-xs font-semibold text-slate-500">{status.isUpcoming ? 'Applications open' : 'Last date to apply'}</p>
          <p className="font-display text-[76px] font-extrabold leading-[1.05] tracking-tight text-slate-900">{parts.day}</p>
          <p className="border-t border-dashed border-slate-300 py-2 text-xs font-semibold text-slate-600">{weekday}</p>
        </div>
      </div>

      {/* Rubber stamp */}
      <div className="absolute -bottom-1 left-3 -rotate-[14deg] rounded-lg bg-white/95 p-1 shadow-lg shadow-black/20">
        <p className={`rounded border-2 px-2.5 py-1 font-display text-sm font-extrabold uppercase tracking-wide ${tone.stamp}`}>{tone.word}</p>
      </div>
    </div>
  );
}
