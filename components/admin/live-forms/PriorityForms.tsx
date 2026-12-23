'use client';

import React from 'react';
import { ArrowDown, ArrowUp, Star, X } from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import { getLiveFormLifecycleStatus, isFormPublished } from '@/lib/live-forms/liveFormsService';
import { canStayOnTop, movePriority } from '@/lib/live-forms/priorityForms';
import { getCategoryLook } from '@/components/live-forms/liveFormUi';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { btn, inputCls } from './editorUi';
import { RankInput } from './RankInput';

/** Why a priority form is not on top right now, or how long it has left. */
function placeNote(form: LiveForm): { text: string; isShown: boolean } {
  if (!isFormPublished(form)) return { text: 'Draft, so students do not see it', isShown: false };
  if (!canStayOnTop(form)) return { text: 'Closed, so it is no longer on top', isShown: false };
  return { text: getLiveFormLifecycleStatus(form).timeRemainingText, isShown: true };
}

interface PriorityFormsProps {
  forms: LiveForm[];
  /** Ids in order. Null when the saved list could not be read, so that nothing overwrites it. */
  priorityIds: string[] | null;
  onChange: (ids: string[]) => void;
}

/** The forms that students see first on the Live Forms page, in an order the admin sets. */
export function PriorityForms({ forms, priorityIds, onChange }: PriorityFormsProps) {
  const ids = priorityIds ?? [];
  const chosen = ids.map((id) => forms.find((form) => form.id === id)).filter((form): form is LiveForm => Boolean(form));
  const available = forms
    .filter((form) => isFormPublished(form) && canStayOnTop(form) && !ids.includes(form.id))
    .sort((a, b) => a.application_last_date.localeCompare(b.application_last_date));

  return (
    <section aria-labelledby="priority-forms" className="rounded-2xl border border-amber-200 bg-amber-50/50 p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 id="priority-forms" className="flex items-center gap-2 font-display text-base font-bold text-slate-900"><Star aria-hidden className="h-4 w-4 fill-amber-400 text-amber-500" /> Priority forms</h2>
          <p className="mt-0.5 text-[13px] text-slate-600">Students see these first on the Live Forms page, in this order. Type a number to move a form.</p>
        </div>
        {priorityIds && (
          <select aria-label="Add a priority form" value="" disabled={available.length === 0} onChange={(e) => onChange([...ids, e.target.value])} className={`${inputCls} sm:!w-64`}>
            <option value="" disabled>{available.length === 0 ? 'Every open form is added' : 'Add a form'}</option>
            {available.map((form) => <option key={form.id} value={form.id}>{form.title} (last date {formatIndianDate(form.application_last_date)})</option>)}
          </select>
        )}
      </div>

      {!priorityIds ? (
        <p role="alert" className="mt-3 text-[13px] font-medium text-rose-700">The saved list could not be read. Reload the page before you change it.</p>
      ) : chosen.length === 0 ? (
        <p className="mt-3 text-[13px] text-slate-500">None yet. Add a form here, or tap the star next to any open form below.</p>
      ) : (
        <ol className="mt-4 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white [overflow-anchor:none]">
          {chosen.map((form, index) => {
            const look = getCategoryLook(form.category);
            const note = placeNote(form);
            return (
              <li key={form.id} className="flex items-center gap-3 px-3 py-2">
                <RankInput label={`Place of ${form.title} among the priority forms`} place={index + 1} total={chosen.length} onMove={(place) => onChange(movePriority(ids, form.id, place))} />
                <span aria-hidden className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white sm:flex ${look.tile}`}><look.icon className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold leading-snug text-slate-900 sm:truncate">{form.title}</p>
                  <p className={`truncate text-xs ${note.isShown ? 'text-slate-500' : 'font-medium text-amber-700'}`}>{note.text}</p>
                </div>
                <div className="flex shrink-0">
                  <button type="button" disabled={index === 0} onClick={() => onChange(movePriority(ids, form.id, index))} aria-label={`Move ${form.title} up in the priority forms`} title="Move up" className={btn.icon}><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" disabled={index === chosen.length - 1} onClick={() => onChange(movePriority(ids, form.id, index + 2))} aria-label={`Move ${form.title} down in the priority forms`} title="Move down" className={btn.icon}><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" onClick={() => onChange(ids.filter((id) => id !== form.id))} aria-label={`Remove ${form.title} from the top`} title="Remove from the top" className={btn.iconDanger}><X className="h-4 w-4" /></button>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
