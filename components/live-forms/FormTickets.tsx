'use client';

import { useId, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ExternalLink, Flag, Plane, Star } from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { formatVacanciesDisplay, getLiveFormLifecycleStatus, type LiveFormLifecycleInfo } from '@/lib/live-forms/liveFormsService';
import { ageRange, qualificationShort, shortOrganization, testLeadsTo } from '@/lib/live-forms/formFacts';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { summarizeFee } from '@/lib/live-forms/feeSummary';
import { dateParts, getCategoryLook } from './liveFormUi';

/* The Live Forms list: every form is a hall ticket whose stub carries the date. */

/** The space does not break, so the number and its unit stay on one line. */
const daysText = (days: number) => (days === 1 ? '1\u00a0day' : `${days}\u00a0days`);

interface Timing {
  /** The date on the stub, and what it means. */
  date: string;
  dateLabel: 'Last date' | 'Opens';
  /** A stamp for the last days, plain text otherwise. */
  isStamped: boolean;
  short: string;
  long: string;
  tone: string;
}

function timing(form: LiveForm, status: LiveFormLifecycleInfo): Timing {
  const days = status.daysRemaining;
  if (status.isUpcoming) {
    const when = days === 1 ? 'tomorrow' : `in ${daysText(days)}`;
    return { date: form.application_start_date, dateLabel: 'Opens', isStamped: false, short: `Opens ${when}`, long: `Opens ${when}`, tone: 'text-indigo-700' };
  }
  const last = { date: form.application_last_date, dateLabel: 'Last date' as const };
  if (status.isCorrectionWindow) return { ...last, isStamped: false, short: 'Only corrections', long: 'Only corrections', tone: 'text-amber-800' };
  if (status.isClosed) return { ...last, isStamped: false, short: 'Closed', long: 'Closed', tone: 'text-slate-600' };
  if (days === 0) return { ...last, isStamped: true, short: 'Last day', long: 'Last day', tone: 'text-rose-700' };
  return { ...last, isStamped: status.isUrgent, short: daysText(days), long: `${daysText(days)} left`, tone: status.isUrgent ? 'text-rose-700' : 'text-emerald-700' };
}

const postCount = (form: LiveForm) => formatVacanciesDisplay(form.vacancies ?? form.vacancies_count).count?.toLocaleString('en-IN');

/** "1,438 posts, 12th pass", or "Entrance test, Graduate". */
function summary(form: LiveForm): string {
  const leadsTo = testLeadsTo(form);
  const count = postCount(form);
  const what = leadsTo ? (leadsTo === 'Certificate' ? 'Eligibility test' : 'Entrance test') : count && `${count} ${count === '1' ? 'post' : 'posts'}`;
  return [what, qualificationShort(form)].filter(Boolean).join(', ');
}

/** "25 Nov to 25 Dec 2026". The year of the first date is left out when both share it. */
function applicationDates(form: LiveForm): string {
  const start = formatIndianDate(form.application_start_date);
  const end = formatIndianDate(form.application_last_date);
  return `${start.slice(-4) === end.slice(-4) ? start.slice(0, -5) : start} to ${end}`;
}

/** Short titles fill the ticket, long ones still fit in two lines. */
const titleSize = (title: string) => (title.length <= 24 ? 'text-xl' : title.length <= 42 ? 'text-[17px]' : 'text-[15px]');

export const categoryIcon = (category: string) => (category === 'Defence' ? Plane : getCategoryLook(category).icon);

const BARCODE = 'repeating-linear-gradient(90deg,#0f172a 0 2px,transparent 2px 4px,#0f172a 4px 5px,transparent 5px 9px,#0f172a 9px 12px,transparent 12px 14px,#0f172a 14px 15px,transparent 15px 19px)';

/** A priority form as a full ticket in the swipe row. The whole ticket leads to the page of the form. */
export function TopFormTicket({ form }: { form: LiveForm }) {
  const time = timing(form, getLiveFormLifecycleStatus(form));
  const date = dateParts(time.date);
  const Icon = categoryIcon(form.category);
  const leadsTo = testLeadsTo(form);
  const facts = [
    { label: leadsTo ? 'Leads to' : 'Posts', value: leadsTo ?? postCount(form) },
    { label: 'Needs', value: qualificationShort(form) },
    { label: 'Fee', value: summarizeFee(form.application_fee, form.fee_details).label.replace(' – ₹', '–') },
  ].filter((fact) => fact.value);

  return (
    <li className="flex w-[82vw] max-w-[296px] shrink-0 snap-start lg:w-[calc((100%-2rem)/3)] lg:max-w-none xl:w-[calc((100%-3rem)/4)]">
      <Link href={`/live-forms/${form.slug}`} className="relative flex w-full flex-col overflow-hidden rounded-[18px] bg-white text-slate-900 active:opacity-90">
        <div className={`flex h-9 shrink-0 items-center gap-2 px-3.5 text-[13px] font-semibold text-white ${getCategoryLook(form.category).solid}`}>
          <Icon aria-hidden className="h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{shortOrganization(form.organization)}</span>
          <Star aria-hidden className="h-4 w-4 shrink-0 fill-saffron-300 text-saffron-300" />
        </div>
        <div className="flex flex-1 flex-col justify-between gap-2.5 px-3.5 pb-3 pt-2.5">
          <h3 className={`line-clamp-2 font-display font-extrabold leading-[1.2] tracking-tight ${titleSize(form.title)}`}>{form.title}</h3>
          <dl className="flex gap-4 max-[359px]:gap-2.5">
            {facts.map((fact) => (
              <div key={fact.label} className="min-w-0">
                <dt className="text-xs text-slate-600">{fact.label}</dt>
                <dd className="truncate text-[13px] font-bold leading-[1.3] max-[359px]:text-xs">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="mx-4 border-t-2 border-dashed border-slate-300" />
        <div className="flex h-16 shrink-0 items-center justify-between px-4">
          <div>
            <p className="text-xs text-slate-600">{time.dateLabel}</p>
            <p className="font-display text-[23px] font-extrabold leading-[1.1]">{date ? `${date.day} ${date.month}` : 'See notice'}</p>
          </div>
          {time.isStamped ? (
            <span className={`tb-stamp rounded-lg border-2 border-current px-2.5 py-1.5 font-display text-[15px] font-extrabold leading-none outline outline-[1.5px] outline-offset-2 outline-current ${time.tone}`}>{time.long}</span>
          ) : (
            <span className="flex flex-col items-end gap-1.5">
              <span className={`text-[13px] font-bold leading-none ${time.tone}`}>{time.long}</span>
              <span aria-hidden className="h-5 w-24" style={{ backgroundImage: BARCODE }} />
            </span>
          )}
        </div>
        {/* Round bites where the stub tears off, in the colour behind the ticket */}
        <span aria-hidden className="absolute -left-2.5 bottom-[55px] h-5 w-5 rounded-full bg-brand-950" />
        <span aria-hidden className="absolute -right-2.5 bottom-[55px] h-5 w-5 rounded-full bg-brand-950" />
      </Link>
    </li>
  );
}

interface FormTicketProps {
  form: LiveForm;
  isSaved: boolean;
  onToggleBookmark: (form: LiveForm) => void;
}

/** One form in the list. Tapping it tears open a second half with the main facts and the buttons. */
export function FormTicket({ form, isSaved, onToggleBookmark }: FormTicketProps) {
  const [isOpen, setIsOpen] = useState(false);
  const panelId = useId();
  const status = getLiveFormLifecycleStatus(form);
  const time = timing(form, status);
  const date = dateParts(time.date);
  const solid = status.isClosed ? 'bg-slate-500' : getCategoryLook(form.category).solid;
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
        <button type="button" aria-expanded={isOpen} aria-controls={panelId} onClick={() => setIsOpen(!isOpen)} className="relative flex min-h-[72px] w-full overflow-hidden rounded-[14px] bg-white text-left text-slate-900 active:bg-slate-50">
          <span className={`flex w-[62px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white text-white ${solid}`}>
            <span className="sr-only">{time.dateLabel} {formatIndianDate(time.date)}. </span>
            <span aria-hidden className="font-display text-[26px] font-extrabold leading-none">{date?.day ?? '?'}</span>
            <span aria-hidden className="mt-0.5 text-[13px] font-bold leading-none">{date?.month}</span>
          </span>
          <span className="flex min-w-0 flex-1 flex-col justify-center py-2.5 pl-3">
            <span className="font-display text-[14.5px] font-bold leading-[1.25]">{form.title}</span>
            <span className="mt-0.5 text-xs leading-4 text-slate-600">{summary(form)}</span>
          </span>
          <span className="flex shrink-0 items-center pl-1.5 pr-2.5">
            {time.isStamped ? (
              <span className={`-rotate-[8deg] rounded-md border-2 border-current px-1.5 py-1 font-display text-xs font-extrabold leading-none ${time.tone}`}>{time.short}</span>
            ) : (
              <span className={`max-w-[68px] text-right text-xs font-bold leading-[1.3] ${time.tone}`}>{time.short}</span>
            )}
          </span>
          <span aria-hidden className="absolute -top-[7px] left-[54px] h-3.5 w-3.5 rounded-full bg-brand-100" />
          <span aria-hidden className="absolute -bottom-[7px] left-[54px] h-3.5 w-3.5 rounded-full bg-brand-100" />
        </button>
      </h3>

      <div id={panelId} inert={!isOpen} className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
        <div className="overflow-hidden">
          <div className="rounded-[14px] border-t-2 border-dashed border-slate-300 bg-white px-3.5 pb-3.5 pt-3 text-slate-900">
            <p className="text-xs leading-4 text-slate-600">{form.organization}</p>
            <dl className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2.5">
              {facts.map((fact) => (
                <div key={fact.label} className="min-w-0">
                  <dt className="text-xs leading-4 text-slate-600">{fact.label}</dt>
                  <dd className="text-[13px] font-bold leading-[1.35]">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-3.5 flex gap-2">
              <Link href={`/live-forms/${form.slug}`} className="flex h-11 flex-1 items-center justify-center rounded-xl border-2 border-slate-900 text-sm font-bold active:bg-slate-100">Full details</Link>
              {applyUrl && (
                <a href={applyUrl} target="_blank" rel="noopener noreferrer" className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-sm font-bold text-white active:opacity-90 ${solid}`}>
                  Apply now <ExternalLink aria-hidden className="h-4 w-4" />
                </a>
              )}
              <button type="button" onClick={() => onToggleBookmark(form)} aria-pressed={isSaved} aria-label={isSaved ? 'Remove from saved' : 'Save form'} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-slate-300 text-slate-600 active:bg-slate-100">
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

const LONG_MONTH = /\b(January|February|March|April|June|July|August|September|October|November|December)\b/gi;

/** "11 Apr", "26–27 Feb" or "Feb 2027". Null when the notice names no date, such as "Based on GATE score". */
function examDay(form: LiveForm): string | null {
  const text = form.exam_date ? formatIndianDate(form.exam_date) : '';
  if (!/\d{4}/.test(text)) return null;
  const short = text.replace(LONG_MONTH, (month) => month.slice(0, 3)).replace(/^(\d+) and (\d+)/, (_, a, b) => (Number(b) === Number(a) + 1 ? `${a}–${b}` : `${a}, ${b}`)).replace(' to ', '–');
  return /^\d/.test(short) ? short.replace(/\s*\d{4}$/, '') : short;
}

interface WideTicketProps extends FormTicketProps {
  onReport: (form: LiveForm) => void;
}

/** One form on a wide screen. The main facts show at once, and the right part tears off to apply. */
export function WideTicket({ form, isSaved, onToggleBookmark, onReport }: WideTicketProps) {
  const status = getLiveFormLifecycleStatus(form);
  const time = timing(form, status);
  const date = dateParts(time.date);
  const look = getCategoryLook(form.category);
  const solid = status.isClosed ? 'bg-slate-500' : look.solid;
  const Icon = categoryIcon(form.category);
  const applyUrl = status.isOpen ? getSafeUrl(form.official_application_url || form.apply_url) : null;
  const leadsTo = testLeadsTo(form);
  const page = `/live-forms/${form.slug}`;
  const facts = [
    { label: leadsTo ? 'Leads to' : 'Posts', value: leadsTo ?? postCount(form) },
    { label: 'Needs', value: qualificationShort(form) },
    { label: 'Fee', value: summarizeFee(form.application_fee, form.fee_details).label.replace(' – ₹', '–') },
    { label: 'Exam', value: examDay(form) },
  ].filter((fact) => fact.value);
  const iconButton = 'flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900';

  return (
    <li className="group flex min-h-[152px] text-slate-900 transition-[filter] duration-200 hover:drop-shadow-[0_10px_16px_rgba(30,27,75,0.16)]">
      <div className="tb-ticket relative flex min-w-0 flex-1 overflow-hidden rounded-l-2xl bg-white">
        <div className={`flex w-[88px] shrink-0 flex-col items-center justify-center border-r-2 border-dashed border-white text-white ${solid}`}>
          <span className="text-xs">{time.dateLabel}</span>
          <span className="mt-1.5 font-display text-[40px] font-extrabold leading-none">{date?.day ?? '?'}</span>
          <span className="mt-1 text-base font-bold leading-none">{date?.month}</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 pb-4 pl-[18px] pr-2 pt-2.5">
          <div>
            <p className="flex h-9 items-center gap-1.5 pr-20 text-[13px] text-slate-600">
              <Icon aria-hidden className={`h-4 w-4 shrink-0 ${status.isClosed ? '' : look.text}`} />
              <span title={form.organization} className="truncate">{shortOrganization(form.organization)}</span>
            </p>
            <h3 className="text-balance pr-2 font-display text-lg font-extrabold leading-[1.25] tracking-tight">
              <Link href={page} className="outline-none after:absolute after:inset-0 after:rounded-l-2xl focus-visible:after:outline focus-visible:after:outline-[3px] focus-visible:after:-outline-offset-[3px] focus-visible:after:outline-brand-600 group-hover:text-brand-700">{form.title}</Link>
            </h3>
          </div>
          <dl className="flex flex-wrap gap-x-3.5 gap-y-1">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-xs text-slate-600">{fact.label}</dt>
                <dd className="text-sm font-bold leading-[1.3]">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="absolute right-2 top-2.5 z-10 flex">
          <button type="button" onClick={() => onReport(form)} title="Report a mistake" aria-label={`Report a mistake in ${form.title}`} className={iconButton}><Flag className="h-4 w-4" /></button>
          <button type="button" onClick={() => onToggleBookmark(form)} aria-pressed={isSaved} title={isSaved ? 'Remove from saved' : 'Save form'} aria-label={isSaved ? 'Remove from saved' : 'Save form'} className={iconButton}>
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-rose-600 text-rose-600' : ''}`} />
          </button>
        </div>
      </div>
      <div className="tb-ticket-tear flex w-[140px] shrink-0 origin-bottom-left flex-col items-center justify-center gap-[18px] rounded-r-2xl border-l-2 border-dashed border-slate-300 bg-white px-3.5 transition-transform duration-200 group-hover:translate-x-1.5 group-hover:rotate-[1.4deg] motion-reduce:transform-none">
        {time.isStamped ? (
          <span className={`tb-stamp whitespace-nowrap rounded-lg border-2 border-current px-2.5 py-1.5 font-display text-[15px] font-extrabold leading-none outline outline-[1.5px] outline-offset-2 outline-current ${time.tone}`}>{time.long}</span>
        ) : (
          <span className="flex flex-col items-center gap-1.5">
            <span className={`text-center text-sm font-bold leading-tight ${time.tone}`}>{time.long}</span>
            <span aria-hidden className="h-4 w-[95px]" style={{ backgroundImage: BARCODE }} />
          </span>
        )}
        <span className="flex w-full flex-col items-center gap-1">
          {applyUrl && (
            <a href={applyUrl} target="_blank" rel="noopener noreferrer" className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-sm font-bold text-white hover:brightness-110 ${solid}`}>
              Apply now <ExternalLink aria-hidden className="h-3.5 w-3.5" />
            </a>
          )}
          <Link href={page} tabIndex={-1} aria-hidden className="text-[13px] font-semibold text-slate-600 hover:text-slate-900 hover:underline">Full details</Link>
        </span>
      </div>
    </li>
  );
}
