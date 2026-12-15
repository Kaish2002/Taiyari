'use client';

import React from 'react';
import { Activity, CheckCircle2, Clock, ExternalLink, Lock, ShieldCheck } from 'lucide-react';
import { LiveForm, LiveFormUpdateItem } from '@/lib/types';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';

interface ResultsUpdatesSectionProps {
  form: LiveForm;
}

export const ResultsUpdatesSection: React.FC<ResultsUpdatesSectionProps> = ({ form }) => {
  // If updates array is explicitly defined, use it
  let updatesList: LiveFormUpdateItem[] = [];

  if (Array.isArray(form.updates) && form.updates.length > 0) {
    updatesList = form.updates;
  } else {
    // Intelligent Lifecycle Projection from verified application fields
    const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);

    // 1. Application Form
    const appStatus = deadline.isClosed ? 'Closed' : deadline.isUpcoming ? 'Upcoming' : 'Released';
    updatesList.push({
      id: 'stage-app-form',
      stage: 'Application Form',
      status: appStatus,
      date_text: deadline.isClosed 
        ? `Closed on ${formatIndianDate(form.application_last_date)}`
        : deadline.isUpcoming 
        ? `Starts ${formatIndianDate(form.application_start_date)}`
        : `Active till ${formatIndianDate(form.application_last_date)}`,
      link_url: !deadline.isClosed ? (form.official_application_url || form.apply_url || undefined) : undefined,
      action_label: 'Apply Online',
      notes: 'Official application submission window',
    });

    // 2. Application Correction
    if (form.correction_start_date || form.correction_last_date) {
      const now = new Date();
      const corStart = form.correction_start_date ? new Date(form.correction_start_date) : null;
      const corEnd = form.correction_last_date ? new Date(form.correction_last_date) : null;
      let corStatus: 'Upcoming' | 'Released' | 'Closed' = 'Upcoming';
      if (corEnd && now > corEnd) corStatus = 'Closed';
      else if (corStart && now >= corStart) corStatus = 'Released';

      updatesList.push({
        id: 'stage-app-correction',
        stage: 'Application Correction Window',
        status: corStatus,
        date_text: `${formatIndianDate(form.correction_start_date)} – ${formatIndianDate(form.correction_last_date)}`,
        notes: 'Editable fields correction portal',
      });
    }

    // 3. Exam Date
    updatesList.push({
      id: 'stage-exam-date',
      stage: 'Exam Date / Schedule',
      status: form.exam_date ? 'Released' : 'Not Released',
      date_text: form.exam_date || 'To be announced by commission',
      notes: form.exam_mode ? `Mode: ${form.exam_mode}` : undefined,
    });

    // 4. Admit Card
    updatesList.push({
      id: 'stage-admit-card',
      stage: 'Admit Card / Hall Ticket',
      status: form.admit_card_url ? 'Released' : 'Not Released',
      date_text: form.admit_card_url ? 'Released for Download' : 'Expected 7-10 days before examination',
      link_url: form.admit_card_url || undefined,
      action_label: 'Download Admit Card',
    });

    // 5. Answer Key
    updatesList.push({
      id: 'stage-answer-key',
      stage: 'Provisional Answer Key',
      status: form.answer_key_url ? 'Released' : 'Not Released',
      date_text: form.answer_key_url ? 'Released with Response Sheet' : 'Expected post examination',
      link_url: form.answer_key_url || undefined,
      action_label: 'Check Answer Key',
    });

    // 6. Result
    updatesList.push({
      id: 'stage-result',
      stage: 'Official Examination Result',
      status: form.result_url ? 'Released' : 'Not Released',
      date_text: form.result_url ? 'Scorecards Declared' : 'To be declared',
      link_url: form.result_url || undefined,
      action_label: 'Check Result',
    });

    // 7. Cut Off & Merit List
    updatesList.push({
      id: 'stage-cutoff',
      stage: 'Cut Off Marks & Merit List',
      status: 'Not Released',
      date_text: 'Will be published along with result',
    });

    // 8. Document Verification / Final Stage
    updatesList.push({
      id: 'stage-dv',
      stage: 'Document Verification & Final Selection',
      status: 'Not Released',
      date_text: 'Subsequent stage post CBT qualification',
    });
  }

  const doneCount = updatesList.filter((u) => u.status === 'Released' || u.status === 'Closed').length;
  const currentIndex = updatesList.findIndex((u) => u.status === 'Upcoming' || u.status === 'Not Released');

  return (
    <section id="updates" className="scroll-mt-36 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5">
        <h2 className="flex items-center gap-2.5 font-display text-base sm:text-lg font-bold text-slate-900">
          <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </span>
          Recruitment tracker
        </h2>
        <span className="text-xs font-semibold text-slate-500">
          <span className="text-slate-900 font-bold">{doneCount}</span> of {updatesList.length} stages out
        </span>
      </div>

      <div className="px-4 sm:px-6 pt-3">
        <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-purple-500 to-indigo-500" style={{ width: `${Math.max((doneCount / Math.max(updatesList.length, 1)) * 100, 4)}%` }} />
        </div>
      </div>

      <ol className="px-4 sm:px-6 pt-4 pb-4 sm:pb-6">
        {updatesList.map((item, i) => {
          const released = item.status === 'Released';
          const closed = item.status === 'Closed';
          const upcoming = item.status === 'Upcoming';
          const isNext = i === currentIndex;
          const link = getSafeUrl(item.link_url) || getSafeUrl(item.download_url);
          return (
            <li key={item.id || item.stage} className="relative flex gap-3 pb-3 last:pb-0">
              {i < updatesList.length - 1 && (
                <span aria-hidden className={`absolute left-[11px] top-7 bottom-0 w-0.5 ${released || closed ? 'bg-purple-200' : 'bg-slate-100'}`} />
              )}
              <span className={`relative z-10 mt-1 w-6 h-6 rounded-full flex items-center justify-center shrink-0 ring-4 ring-white ${
                released ? 'bg-emerald-500 text-white' : closed ? 'bg-slate-400 text-white' : isNext || upcoming ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-400'
              }`}>
                {released ? <CheckCircle2 className="w-3.5 h-3.5" /> : closed ? <Lock className="w-3 h-3" /> : isNext || upcoming ? <Clock className="w-3.5 h-3.5" /> : <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
              </span>
              <div className={`flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 ${
                isNext ? 'bg-purple-50/70 ring-1 ring-purple-100' : released ? 'bg-emerald-50/40' : ''
              }`}>
                <div className="min-w-0">
                  <div className={`text-[13px] sm:text-sm font-semibold ${released || isNext || upcoming ? 'text-slate-900' : 'text-slate-500'}`}>{item.stage}</div>
                  {item.date_text && <div className={`text-xs ${released ? 'text-emerald-700 font-medium' : 'text-slate-500'}`}>{item.date_text}</div>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                    released ? 'bg-emerald-100 text-emerald-800' : closed ? 'bg-slate-200 text-slate-600' : upcoming ? 'bg-purple-100 text-purple-800' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {released ? 'Out' : closed ? 'Closed' : upcoming ? 'Upcoming' : 'Awaited'}
                  </span>
                  {link && (released || upcoming) && (
                    <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-brand-700">
                      {item.action_label || 'Open'} <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="flex items-center gap-2 px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50/60 text-[11px] text-slate-500">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        Stages are updated from {form.organization} announcements.
      </div>
    </section>
  );
};

export default ResultsUpdatesSection;
