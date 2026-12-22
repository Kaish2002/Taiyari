'use client';

import Link from 'next/link';
import { ArrowRight, Bookmark, ExternalLink, GraduationCap, IndianRupee, Users, Timer } from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import { formatIndianDate, isNewThisWeek } from '@/lib/utils/deadlineHelper';
import { getLiveFormLifecycleStatus, formatVacanciesDisplay } from '@/lib/live-forms/liveFormsService';
import { isAdmissionTest } from '@/lib/live-forms/formFacts';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { summarizeFee } from '@/lib/live-forms/feeSummary';
import { getCategoryLook, applicationWindowProgress, qualificationShort, ageLabel, dateParts } from './liveFormUi';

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
  const admissionTest = isAdmissionTest(form);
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

  const start = dateParts(form.application_start_date);
  const end = dateParts(form.application_last_date);
  const daysLeft = Math.max(0, status.daysRemaining || 0);
  const centreLabel = status.isClosed
    ? 'Closed'
    : status.isUpcoming
      ? 'Not open yet'
      : daysLeft === 0
        ? 'Last day'
        : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`;

  const CalendarTile = ({ label, parts, raw, accent }: { label: string; parts: ReturnType<typeof dateParts>; raw?: string | null; accent?: boolean }) => (
    <div className="flex flex-col items-center gap-1 shrink-0">
      <span className={`text-[10px] font-bold uppercase tracking-wider ${accent ? 'text-rose-500' : 'text-slate-400'}`}>{label}</span>
      <div className={`w-[62px] rounded-xl overflow-hidden bg-white ring-1 shadow-sm text-center ${accent ? 'ring-rose-200' : 'ring-slate-200'}`}>
        <div className={`py-0.5 text-[10px] font-bold uppercase tracking-wider text-white ${accent ? 'bg-rose-500' : 'bg-slate-800'}`}>
          {parts ? parts.month : '—'}
        </div>
        <div className={`font-display text-[22px] font-extrabold leading-none pt-1.5 ${accent ? 'text-rose-600' : 'text-slate-900'}`}>{parts ? parts.day : '?'}</div>
        <div className="text-[10px] font-semibold text-slate-400 pb-1">{parts ? parts.year : (raw || 'TBA')}</div>
      </div>
    </div>
  );

  return (
    <article className="group relative flex flex-col rounded-2xl bg-white border border-slate-200/90 overflow-hidden shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-brand-200 hover:shadow-[0_16px_40px_-16px_rgba(79,70,229,0.30)] hover:-translate-y-1 transition-all duration-200">
      {/* Category band */}
      <div className={`relative px-4 sm:px-5 pt-4 pb-3.5 bg-gradient-to-b ${look.band} to-white`}>
        <div aria-hidden className={`absolute -right-6 -top-6 w-24 h-24 rounded-full bg-gradient-to-br ${look.tile} opacity-[0.08]`} />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-10 h-10 rounded-xl bg-gradient-to-br ${look.tile} text-white flex items-center justify-center shrink-0 shadow-md ring-2 ring-white`}>
              <Icon className="w-5 h-5" />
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

        <h3 className="relative mt-3 font-display text-[15px] sm:text-base font-bold text-slate-900 leading-snug line-clamp-2 min-h-[2.75em] group-hover:text-brand-700 transition-colors">
          <Link href={`/live-forms/${form.slug}`} className="after:absolute after:inset-0 focus:outline-none">
            {form.title}
          </Link>
        </h3>
      </div>

      <div className="px-4 sm:px-5 pb-4 flex-1 flex flex-col gap-3.5">
        {/* Application window: start tile, progress connector, last date tile */}
        <div className="flex items-end gap-2">
          <CalendarTile label="Starts" parts={start} raw={form.application_start_date} />
          <div className="flex-1 min-w-0 pb-5">
            <div className={`text-center text-[11px] font-bold mb-1.5 ${status.isUrgent ? 'text-rose-600' : status.isUpcoming ? 'text-indigo-600' : status.isClosed ? 'text-slate-400' : 'text-emerald-700'}`}>
              {centreLabel}
            </div>
            <div className="relative h-1.5 rounded-full bg-slate-100">
              <div
                className={`absolute inset-y-0 left-0 rounded-full bg-gradient-to-r ${status.isUpcoming ? 'from-indigo-200 to-indigo-300' : status.isClosed ? 'from-slate-300 to-slate-400' : barColour}`}
                style={{ width: `${status.isUpcoming ? 0 : status.isClosed ? 100 : Math.max(progress ?? 0, 6)}%` }}
              />
              {!status.isUpcoming && !status.isClosed && (
                <span
                  className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-white ring-2 ${status.isUrgent ? 'ring-rose-500' : 'ring-emerald-500'}`}
                  style={{ left: `${Math.max(progress ?? 0, 6)}%` }}
                />
              )}
            </div>
          </div>
          <CalendarTile label="Last date" parts={end} raw={form.application_last_date} accent={status.isUrgent} />
        </div>

        {/* Fee + posts */}
        <div className="grid grid-cols-[1.4fr_1fr] rounded-xl overflow-hidden ring-1 ring-slate-200/80">
          <div className="flex items-center gap-2.5 px-3 py-2.5 bg-emerald-50/70">
            <span className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0">
              <IndianRupee className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-emerald-700/70">Application fee</div>
              <div className="font-display text-[15px] font-extrabold text-emerald-800 truncate" title={fee.hint}>{fee.label}</div>
            </div>
          </div>
          <div className="flex items-center gap-2 px-3 py-2.5 bg-white border-l border-slate-200/80 min-w-0">
            <Users className="w-4 h-4 text-slate-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">{admissionTest ? 'Leads to' : 'Posts'}</div>
              <div className="font-display text-[15px] font-extrabold text-slate-900 truncate">
                {admissionTest ? 'Admission' : vacancies.count ? vacancies.count.toLocaleString('en-IN') : form.vacancies ? vacancies.text : 'See notice'}
              </div>
            </div>
          </div>
        </div>

        {/* Quick facts */}
        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold text-slate-600">
          {qual && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100">
              <GraduationCap className="w-3 h-3 text-slate-400" />
              {qual}
            </span>
          )}
          {age && <span className="inline-flex items-center px-2 py-1 rounded-lg bg-slate-100">Age {age}</span>}
          {form.exam_date && (
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100">
              <Timer className="w-3 h-3 text-slate-400" />
              Exam {formatIndianDate(form.exam_date)}
            </span>
          )}
        </div>
      </div>

      {/* Footer actions sit above the stretched link */}
      <div className="relative z-10 mt-auto flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-slate-100 bg-slate-50/50">
        <Link href={`/live-forms/${form.slug}`} className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-800">
          Full details
          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onReport(form)}
            className="hidden sm:inline-flex px-2 py-1.5 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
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
              className="inline-flex items-center gap-1 px-4 py-2 sm:px-3.5 sm:py-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white text-xs font-bold shadow-sm shadow-brand-600/30 transition-colors"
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
