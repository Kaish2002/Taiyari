'use client';

import Link from 'next/link';
import { ArrowRight, Bookmark, CalendarCheck2, CalendarX2, ExternalLink, GraduationCap, IndianRupee, Users, Timer } from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import { formatIndianDate, isNewThisWeek } from '@/lib/utils/deadlineHelper';
import { getLiveFormLifecycleStatus, formatVacanciesDisplay } from '@/lib/live-forms/liveFormsService';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { summarizeFee } from '@/lib/live-forms/feeSummary';
import { getCategoryLook, applicationWindowProgress, qualificationShort, ageLabel } from './liveFormUi';

interface Props {
  form: LiveForm;
  isSaved: boolean;
  onToggleBookmark: (form: LiveForm) => void;
  onReport: (form: LiveForm) => void;
}

export function LiveFormListCard({ form, isSaved, onToggleBookmark, onReport }: Props) {
  const status = getLiveFormLifecycleStatus(form);
  const look = getCategoryLook(form.category);
  const Icon = look.icon;
  const fee = summarizeFee(form.application_fee, form.fee_details);
  const vacancies = formatVacanciesDisplay(form.vacancies ?? form.vacancies_count);
  const qual = qualificationShort(form);
  const age = ageLabel(form);
  const progress = applicationWindowProgress(form);
  const isNew = isNewThisWeek(form.created_at);
  const applyUrl = !status.isClosed ? getSafeUrl(form.official_application_url || form.apply_url) : null;

  const pill = status.isClosed
    ? { cls: 'bg-slate-100 text-slate-600', dot: 'bg-slate-400', text: 'Closed' }
    : status.isUpcoming
      ? { cls: 'bg-indigo-50 text-indigo-700', dot: 'bg-indigo-500', text: status.timeRemainingText || 'Opening soon' }
      : status.isUrgent
        ? { cls: 'bg-rose-50 text-rose-700', dot: 'bg-rose-500 animate-pulse', text: status.timeRemainingText }
        : { cls: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', text: status.timeRemainingText || 'Open' };

  const barColour = status.isUrgent ? 'from-rose-500 to-orange-400' : 'from-emerald-500 to-teal-400';

  return (
    <article className="group relative flex flex-col rounded-2xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-brand-200 hover:shadow-[0_12px_32px_-12px_rgba(79,70,229,0.25)] hover:-translate-y-0.5 transition-all duration-200">
      <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3.5">
        {/* Who + status */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-9 h-9 rounded-xl bg-gradient-to-br ${look.tile} text-white flex items-center justify-center shrink-0 shadow-sm`}>
              <Icon className="w-[18px] h-[18px]" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className={`text-[11px] font-bold uppercase tracking-wide ${look.text}`}>{form.category}</span>
                {isNew && (
                  <span className="px-1.5 py-px rounded-md bg-saffron-100 text-saffron-800 text-[9px] font-black uppercase tracking-wide">New</span>
                )}
              </div>
              <div className="text-xs text-slate-500 truncate">{form.organization}</div>
            </div>
          </div>
          <span className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${pill.cls}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${pill.dot}`} />
            {pill.text}
          </span>
        </div>

        {/* Title, the whole card links through it */}
        <h3 className="font-display text-[15px] sm:text-base font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-brand-700 transition-colors">
          <Link href={`/live-forms/${form.slug}`} className="after:absolute after:inset-0 after:rounded-2xl focus:outline-none">
            {form.title}
          </Link>
        </h3>

        {/* The three things people look for first */}
        <dl className="grid grid-cols-3 rounded-xl border border-slate-200/80 bg-slate-50/70 divide-x divide-slate-200/80 overflow-hidden">
          <div className="px-2.5 py-2.5 sm:px-3">
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <CalendarCheck2 className="w-3 h-3" /> Starts
            </dt>
            <dd className="mt-1 text-[13px] font-bold text-slate-800 whitespace-nowrap">{formatIndianDate(form.application_start_date)}</dd>
          </div>
          <div className={`px-2.5 py-2.5 sm:px-3 ${status.isUrgent ? 'bg-rose-50/80' : ''}`}>
            <dt className={`flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${status.isUrgent ? 'text-rose-500' : 'text-slate-400'}`}>
              <CalendarX2 className="w-3 h-3" /> Last date
            </dt>
            <dd className={`mt-1 text-[13px] font-bold whitespace-nowrap ${status.isUrgent ? 'text-rose-700' : 'text-slate-900'}`}>
              {formatIndianDate(form.application_last_date)}
            </dd>
          </div>
          <div className="px-2.5 py-2.5 sm:px-3" title={fee.hint}>
            <dt className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              <IndianRupee className="w-3 h-3" /> Fee
            </dt>
            <dd className="mt-1 text-[13px] font-bold text-emerald-700 truncate">{fee.label}</dd>
          </div>
        </dl>

        {/* Window progress */}
        {progress !== null && !status.isClosed && (
          <div>
            <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div className={`h-full rounded-full bg-gradient-to-r ${status.isUpcoming ? 'from-indigo-300 to-indigo-400' : barColour}`} style={{ width: `${status.isUpcoming ? 0 : Math.max(progress, 4)}%` }} />
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Timer className="w-3 h-3" />
                {status.isUpcoming ? 'Window not open yet' : status.daysRemaining <= 0 ? 'Last day to apply' : `${progress}% of window gone`}
              </span>
              {form.exam_date && <span className="truncate">Exam: {formatIndianDate(form.exam_date)}</span>}
            </div>
          </div>
        )}

        {/* Quick facts */}
        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100">
            <Users className="w-3 h-3 text-slate-400" />
            {vacancies.count ? `${vacancies.count.toLocaleString('en-IN')} posts` : vacancies.text}
          </span>
          {qual && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100">
              <GraduationCap className="w-3 h-3 text-slate-400" />
              {qual}
            </span>
          )}
          {age && <span className="inline-flex items-center px-2 py-1 rounded-lg bg-slate-100">Age {age}</span>}
        </div>
      </div>

      {/* Footer actions sit above the stretched link */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-slate-100">
        <Link href={`/live-forms/${form.slug}`} className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-800">
          Full details
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onReport(form)}
            className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
          >
            Report
          </button>
          <button
            type="button"
            onClick={() => onToggleBookmark(form)}
            aria-label={isSaved ? 'Remove from saved' : 'Save form'}
            className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-colors"
          >
            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
          </button>
          {applyUrl && (
            <a
              href={applyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-brand-700 text-white text-xs font-bold transition-colors"
            >
              Apply
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export default LiveFormListCard;
