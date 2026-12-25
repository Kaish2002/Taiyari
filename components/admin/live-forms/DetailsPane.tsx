'use client';

import React from 'react';
import { getCategoryLook } from '@/components/live-forms/liveFormUi';
import { LIVE_FORM_CATEGORIES } from '@/lib/live-forms/liveFormSchema';
import { daysBetween, type EditorDraft, type EditorIssue } from '@/lib/live-forms/editorChecks';
import { slugify } from '@/lib/live-forms/formText';
import { EditorCard, Field, PairRowsField, StepsField, TextField, inputCls } from './editorUi';

const FEE_GROUPS = ['General/OBC/EWS', 'General', 'OBC', 'SC/ST', 'Female', 'PwD', 'Ex-servicemen'];
const RELAXATION_GROUPS = ['OBC', 'SC/ST', 'PwD', 'Ex-servicemen'];
const STEPS = ['Written exam', 'Prelims', 'Mains', 'Skill test', 'Physical test', 'Interview', 'Document verification', 'Medical exam'];

const weekday = (iso: string) => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return '';
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' });
};

const toAge = (value: string) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : null;
};

interface DetailsPaneProps {
  draft: EditorDraft;
  patch: (changes: Partial<EditorDraft>) => void;
  issues: EditorIssue[];
  /** Empty fields are only marked once the admin has tried to save. */
  hasTriedSaving: boolean;
  /** Set when the form is already public, because its web address may have been shared. */
  liveSlug: string | null;
}

export function DetailsPane({ draft, patch, issues, hasTriedSaving, liveSlug }: DetailsPaneProps) {
  const notes = (field: keyof EditorDraft): { error?: string; warning?: string } => {
    const isFilled = Boolean(draft[field]);
    const found = issues.find((i) => i.field === field && (isFilled || (hasTriedSaving && i.level !== 'warning')));
    if (!found) return {};
    return found.level === 'warning' ? { warning: found.message } : { error: found.message };
  };
  const text = (field: keyof EditorDraft) => ({
    id: `ed-${field}`,
    value: String(draft[field] ?? ''),
    onChange: (value: string) => patch({ [field]: value } as Partial<EditorDraft>),
    ...notes(field),
  });

  const windowDays = daysBetween(draft.startDate, draft.lastDate);
  const slug = draft.slug.trim() || slugify(draft.title);
  const categoryError = notes('category').error;

  return (
    <div className="space-y-5">
      <EditorCard id="ed-basics" title="Basics" description="What the form is and who is hiring.">
        <TextField {...text('title')} label="Form title" required placeholder="RRB JE Recruitment 2027" hint="Use the name students search for, with the year." />

        <div className="grid gap-5 sm:grid-cols-2">
          <TextField {...text('organization')} label="Organisation" required placeholder="Railway Recruitment Boards" />
          <TextField {...text('vacancies')} label="Vacancies" placeholder="7,951" hint="Total posts in the notice." />
        </div>

        <fieldset id="ed-category" tabIndex={-1} className="focus:outline-none">
          <legend className="mb-1.5 text-[13px] font-semibold text-slate-700">Category<span className="text-rose-600" aria-hidden="true"> *</span></legend>
          <div className="flex flex-wrap gap-2">
            {LIVE_FORM_CATEGORIES.map((category) => {
              const Icon = getCategoryLook(category).icon;
              const isOn = draft.category === category;
              return (
                <label
                  key={category}
                  className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border px-3 text-[13px] font-semibold transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-500/25 ${
                    isOn ? 'border-brand-600 bg-brand-50 text-brand-800' : categoryError ? 'border-rose-300 text-slate-600 hover:border-rose-400' : 'border-slate-300 text-slate-600 hover:border-slate-400 hover:text-slate-900'
                  }`}
                >
                  <input type="radio" name="live-form-category" className="sr-only" checked={isOn} onChange={() => patch({ category })} />
                  <Icon className={`h-4 w-4 ${isOn ? 'text-brand-600' : 'text-slate-400'}`} />
                  {category}
                </label>
              );
            })}
          </div>
          {categoryError && <p className="mt-1.5 text-xs font-medium text-rose-700">{categoryError}</p>}
        </fieldset>

        <TextField {...text('description')} label="Short introduction" rows={2} placeholder="One or two sentences about this recruitment." hint="Shown under the title and in Google results." />

        <Field
          id="ed-slug"
          label="Web address"
          {...notes('slug')}
          hint={liveSlug && slug !== liveSlug ? 'Links that students already saved or shared will stop working.' : 'Made from the title. Change it only if you need a shorter one.'}
        >
          {(props) => (
            <div className="flex items-stretch overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
              <span className="hidden items-center border-r border-slate-200 bg-slate-50 px-3.5 text-[13px] text-slate-500 sm:flex">taiyaribook.com/live-forms/</span>
              <input
                {...props}
                type="text"
                value={draft.slug}
                placeholder={slugify(draft.title) || 'rrb-je-recruitment-2027'}
                onChange={(e) => patch({ slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-') })}
                className="h-11 min-w-0 flex-1 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </div>
          )}
        </Field>
      </EditorCard>

      <EditorCard id="ed-dates" title="Dates" description="The countdown, reminders and open or closed status come from these.">
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField {...text('notificationDate')} label="Notification date" type="date" />
          <TextField {...text('startDate')} label="Applications start" type="date" required hint={weekday(draft.startDate)} />
          <TextField
            {...text('lastDate')}
            label="Last date to apply"
            type="date"
            required
            hint={windowDays !== null && windowDays >= 0 ? `${weekday(draft.lastDate)}, open for ${windowDays} ${windowDays === 1 ? 'day' : 'days'}` : weekday(draft.lastDate)}
          />
        </div>
        <div className="grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <TextField {...text('feePaymentLastDate')} label="Last date to pay the fee" type="date" hint="Only if it differs from the last date to apply." />
          <TextField {...text('examDate')} label="Exam date" placeholder="June 2027" hint="A date, a month, or leave empty until it is announced." />
          <TextField {...text('correctionStart')} label="Correction window opens" type="date" />
          <TextField {...text('correctionLast')} label="Correction window closes" type="date" />
        </div>
      </EditorCard>

      <EditorCard id="ed-eligibility" title="Eligibility and fee" description="Rows here become the tables on the page.">
        <TextField {...text('eligibility')} id="ed-eligibility-text" label="Who can apply" required placeholder="Diploma or degree in engineering" />
        <TextField
          {...text('eduQual')}
          label="Qualification for each post"
          rows={3}
          placeholder={'Junior Engineer: Diploma in Civil Engineering\nChemical Supervisor: Degree in Chemical Technology'}
          hint="One post per line, written as Post: Qualification."
        />

        <div className="grid gap-5 sm:grid-cols-3">
          <Field id="ed-ageMin" label="Minimum age" {...notes('ageMin')}>
            {(props) => <input {...props} type="number" min={0} max={80} inputMode="numeric" value={draft.ageMin ?? ''} placeholder="18" onChange={(e) => patch({ ageMin: toAge(e.target.value) })} className={inputCls} />}
          </Field>
          <Field id="ed-ageMax" label="Maximum age" {...notes('ageMax')} hint="Leave empty if there is no limit.">
            {(props) => <input {...props} type="number" min={0} max={80} inputMode="numeric" value={draft.ageMax ?? ''} placeholder="33" onChange={(e) => patch({ ageMax: toAge(e.target.value) })} className={inputCls} />}
          </Field>
          <TextField {...text('ageAsOnDate')} label="Age counted on" type="date" hint="The age checker uses this date." />
        </div>

        <PairRowsField id="ed-ageRelaxation" label="Age relaxation" kind="relaxation" value={draft.ageRelaxation} onChange={(ageRelaxation) => patch({ ageRelaxation })} presets={RELAXATION_GROUPS} labelPlaceholder="Group" valuePlaceholder="5 years" />
        <PairRowsField id="ed-fee" label="Application fee" required kind="fee" value={draft.fee} onChange={(fee) => patch({ fee })} presets={FEE_GROUPS} labelPlaceholder="Group" valuePlaceholder="₹500" error={notes('fee').error} hint="Enter 0 for groups that pay nothing." />
      </EditorCard>

      <EditorCard id="ed-selection" title="Selection and exam" description="The stages a candidate goes through, in order.">
        <StepsField id="ed-selectionProcess" label="Selection steps" value={draft.selectionProcess} onChange={(selectionProcess) => patch({ selectionProcess })} presets={STEPS} />
        <TextField
          {...text('examPattern')}
          label="Exam pattern"
          rows={3}
          placeholder={'Tier 1: 100 questions, 200 marks, 60 minutes\nTier 2: 150 questions, 450 marks, 150 minutes'}
          hint="Start each line with the paper name and a colon to show it as a card."
        />
        <TextField
          {...text('requiredDocuments')}
          label="Documents to keep ready"
          rows={3}
          placeholder={'Passport size photo\nSignature\nClass 10 certificate'}
          hint="One per line. Students see this as a checklist."
        />
      </EditorCard>

      <EditorCard id="ed-links" title="Official links" description="Always use the recruiting body's own website.">
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField {...text('applyUrl')} label="Application link" type="url" required placeholder="https://ssc.gov.in/apply" />
          <TextField {...text('website')} label="Official website" type="url" placeholder="https://ssc.gov.in" />
        </div>
      </EditorCard>
    </div>
  );
}
