'use client';

import React from 'react';
import { Activity, ShieldCheck } from 'lucide-react';
import { LiveForm, LiveFormUpdateItem } from '@/lib/types';
import { ResultUpdateItem } from './ResultUpdateItem';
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

  return (
    <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
              Results & Exam Updates
            </h2>
            <p className="text-xs text-slate-500">
              Live lifecycle tracker from application submission to final merit list announcement.
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 text-xs text-slate-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Verified from <strong>{form.organization}</strong></span>
        </div>
      </div>

      {/* Lifecycle Updates List */}
      <div className="space-y-2.5">
        {updatesList.map((item) => (
          <ResultUpdateItem
            key={item.id || item.stage}
            item={item}
          />
        ))}
      </div>
    </div>
  );
};

export default ResultsUpdatesSection;
