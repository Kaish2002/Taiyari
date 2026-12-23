'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronDown, ExternalLink } from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { formatVacanciesDisplay, getLiveFormLifecycleStatus, type LiveFormLifecycleInfo } from '@/lib/live-forms/liveFormsService';
import { ageRange, qualificationShort, testLeadsTo } from '@/lib/live-forms/formFacts';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { summarizeFee } from '@/lib/live-forms/feeSummary';
import { dateParts } from './liveFormUi';

/** What the row says about time, and its colours. The tile shows the opening date until the form opens. */
function timing(form: LiveForm, status: LiveFormLifecycleInfo) {
  const days = status.daysRemaining;
  if (status.isUpcoming) {
    return { date: form.application_start_date, dateLabel: 'Opens', text: days === 1 ? 'Opens tomorrow' : `Opens in ${days} days`, strip: 'bg-indigo-600', tone: 'text-indigo-700' };
  }
  const last = { date: form.application_last_date, dateLabel: 'Last date' };
  if (status.isCorrectionWindow) return { ...last, text: 'Only corrections open', strip: 'bg-amber-600', tone: 'text-amber-700' };
  if (status.isClosed) return { ...last, text: 'Closed', strip: 'bg-slate-400', tone: 'text-slate-500' };
  const text = days === 0 ? 'Last day' : days === 1 ? '1 day left' : `${days} days left`;
  return status.isUrgent
    ? { ...last, text, strip: 'bg-rose-600', tone: 'text-rose-700' }
    : { ...last, text, strip: 'bg-slate-800', tone: 'text-emerald-700' };
}

function postsText(form: LiveForm): string | null {
  const leadsTo = testLeadsTo(form);
  if (leadsTo) return leadsTo === 'Certificate' ? 'Eligibility test' : 'Entrance test';
  const { count } = formatVacanciesDisplay(form.vacancies ?? form.vacancies_count);
  return count ? `${count.toLocaleString('en-IN')} ${count === 1 ? 'post' : 'posts'}` : null;
}

/** "25 Nov to 25 Dec 2026". The year of the first date is left out when both share it. */
function applicationDates(form: LiveForm): string {
  const start = formatIndianDate(form.application_start_date);
  const end = formatIndianDate(form.application_last_date);
  return `${start.slice(-4) === end.slice(-4) ? start.slice(0, -5) : start} to ${end}`;
}

interface MobileFormRowProps {
  form: LiveForm;
  isSaved: boolean;
  onToggleBookmark: (form: LiveForm) => void;
}

/** One form as a short row on the phone. Tapping it opens the main facts and the buttons below it. */
export function MobileFormRow({ form, isSaved, onToggleBookmark }: MobileFormRowProps) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const status = getLiveFormLifecycleStatus(form);
  const time = timing(form, status);
  const tile = dateParts(time.date);
  const extras = [postsText(form), qualificationShort(form)].filter(Boolean);
  const applyUrl = status.isOpen ? getSafeUrl(form.official_application_url || form.apply_url) : null;

  const facts = [
    { label: 'Application fee', value: summarizeFee(form.application_fee, form.fee_details).label },
    { label: 'Age limit', value: ageRange(form) || 'See notice' },
    { label: 'Applications', value: applicationDates(form) },
    { label: 'Exam', value: form.exam_date ? formatIndianDate(form.exam_date) : 'Not announced' },
  ];

  return (
    <li>
      <h3>
        <button type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors active:bg-slate-50">
          <span className="w-11 shrink-0 overflow-hidden rounded-lg bg-white text-center ring-1 ring-slate-200">
            <span className="sr-only">{time.dateLabel} {formatIndianDate(time.date)}. </span>
            <span aria-hidden className={`block py-0.5 text-[10px] font-bold uppercase leading-3 tracking-wide text-white ${time.strip}`}>{tile?.month ?? 'Date'}</span>
            <span aria-hidden className="block py-0.5 font-display text-lg font-extrabold leading-6 text-slate-900">{tile?.day ?? '?'}</span>
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 font-display text-sm font-bold leading-[1.3] text-slate-900">{form.title}</span>
            {/* Each fact wraps as a whole. The dot before the first one on a line falls outside and is cut off. */}
            <span className="mt-0.5 block overflow-hidden text-xs leading-4 text-slate-500">
              <span className="-ml-3 flex flex-wrap">
                <span className={`pl-3 font-bold ${time.tone}`}>{time.text}</span>
                {extras.map((text) => <span key={text} className="relative pl-3 before:absolute before:left-1 before:content-['·']">{text}</span>)}
              </span>
            </span>
          </span>
          <ChevronDown aria-hidden className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      </h3>

      <div id={panelId} inert={!isOpen} className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <div className="border-t border-slate-100 bg-slate-50 px-3 pb-3 pt-2.5">
            <p className="text-xs leading-4 text-slate-600">{form.organization}</p>
            <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {facts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className="text-[11px] leading-4 text-slate-500">{fact.label}</dt>
                  <dd className="text-[13px] font-semibold leading-[1.35] text-slate-900">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3 flex gap-2">
              <Link href={`/live-forms/${form.slug}`} className="flex h-10 flex-1 items-center justify-center rounded-xl border border-slate-300 bg-white text-[13px] font-bold text-slate-800 active:bg-slate-100">Full details</Link>
              {applyUrl && (
                <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 text-[13px] font-bold text-white active:bg-brand-700">
                  Apply <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                </a>
              )}
              <button type="button" onClick={() => onToggleBookmark(form)} aria-pressed={isSaved} aria-label={isSaved ? 'Remove from saved' : 'Save form'} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-500 active:bg-slate-100">
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-rose-500 text-rose-500' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}
