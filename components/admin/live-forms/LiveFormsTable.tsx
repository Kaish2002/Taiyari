'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Activity, BookOpen, Braces, ChevronDown, ChevronUp, Eye, FileText, Pencil, Plus, Search, Star, Trash2, TrendingUp } from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import { formPlaces, placeForm, type FormRanks } from '@/lib/live-forms/formRanks';
import { getLiveFormLifecycleStatus, isFormPublished } from '@/lib/live-forms/liveFormsService';
import { applicationWindowProgress, getCategoryLook } from '@/components/live-forms/liveFormUi';
import { canStayOnTop } from '@/lib/live-forms/priorityForms';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { PriorityForms } from './PriorityForms';
import { RankInput } from './RankInput';
import { btn, inputCls } from './editorUi';

export type EditorPane = 'general' | 'documents' | 'cutoffs' | 'guide' | 'updates' | 'quiz';

const arrow = 'flex h-[18px] w-6 items-center justify-center rounded text-slate-400 hover:bg-slate-200 hover:text-slate-900 disabled:pointer-events-none disabled:opacity-30';

type View = 'all' | 'live' | 'closing' | 'closed' | 'draft';

const isLive = (f: LiveForm) => (f.publication_status || f.status) === 'published';

function matchesView(form: LiveForm, view: View): boolean {
  if (view === 'all') return true;
  if (view === 'draft') return !isLive(form);
  if (!isLive(form)) return false;
  const status = getLiveFormLifecycleStatus(form);
  if (view === 'closing') return status.isClosingSoon;
  if (view === 'closed') return status.isClosed;
  return !status.isClosed;
}

const VIEWS: { id: View; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live' },
  { id: 'closing', label: 'Closing in 3 days' },
  { id: 'closed', label: 'Closed' },
  { id: 'draft', label: 'Drafts' },
];

function contentParts(f: LiveForm) {
  const scores = Array.isArray(f.cutoff_datasets) ? f.cutoff_datasets.reduce((sum, ds) => sum + (ds.records?.length || 0), 0) : 0;
  const docs = Array.isArray(f.documents) ? f.documents.length : 0;
  const stages = Array.isArray(f.updates) ? f.updates.length : 0;
  return [
    { pane: 'documents' as const, icon: FileText, isDone: docs > 0, title: docs ? `${docs} official ${docs === 1 ? 'document' : 'documents'}` : 'Add official documents' },
    { pane: 'updates' as const, icon: Activity, isDone: stages > 0, title: stages ? `${stages} tracker stages` : 'Tracker is automatic. Add your own stages' },
    { pane: 'cutoffs' as const, icon: TrendingUp, isDone: scores > 0, title: scores ? `${scores} cutoff scores` : 'Add previous cutoffs' },
    { pane: 'guide' as const, icon: BookOpen, isDone: Boolean(f.exam_guide && f.exam_guide.is_published !== false), title: f.exam_guide ? 'Exam guide' : 'Add an exam guide' },
  ];
}

interface LiveFormsTableProps {
  forms: LiveForm[];
  loading: boolean;
  onCreate: () => void;
  onImport: () => void;
  onEdit: (form: LiveForm, pane: EditorPane) => void;
  onTogglePublication: (form: LiveForm) => void;
  /** Ids of the forms on top of the Live Forms page, in order. Null when they could not be read. */
  priorityIds: string[] | null;
  onChangePriority: (ids: string[]) => void;
  /** Places that the admin gave to single forms. Null when they could not be read. */
  ranks: FormRanks | null;
  onChangeRanks: (ranks: FormRanks, message: string) => void;
  onDelete: (form: LiveForm) => void;
}

export function LiveFormsTable({ forms, loading, onCreate, onImport, onEdit, onTogglePublication, priorityIds, onChangePriority, ranks, onChangeRanks, onDelete }: LiveFormsTableProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [view, setView] = useState<View>('all');

  const counts = useMemo(
    () => Object.fromEntries(VIEWS.map((v) => [v.id, forms.filter((f) => matchesView(f, v.id)).length])) as Record<View, number>,
    [forms]
  );
  const categories = useMemo(() => Array.from(new Set(forms.map((f) => f.category))).sort(), [forms]);

  const published = useMemo(() => forms.filter((f) => isFormPublished(f)), [forms]);
  const places = useMemo(() => formPlaces(published, ranks ?? {}), [published, ranks]);
  const rankedCount = ranks ? Object.keys(ranks).filter((id) => places.has(id)).length : 0;
  const move = (form: LiveForm, place: number | null) => {
    if (!ranks) return;
    const next = placeForm(published, ranks, form.id, place);
    onChangeRanks(next, place === null ? `${form.title} follows its last date again.` : `${form.title} is now number ${next[form.id]}.`);
  };
  const clearRanks = () => {
    if (confirm('Sort every form by its last date again? The numbers you set are cleared.')) onChangeRanks({}, 'Every form follows its last date again.');
  };

  const needle = query.trim().toLowerCase();
  // Drafts wait on top, then the forms as students see them, then the closed ones
  const position = (f: LiveForm) => places.get(f.id) ?? (isLive(f) ? places.size + 1 : 0);
  const shown = forms
    .filter(
      (f) =>
        matchesView(f, view) &&
        (category === 'all' || f.category === category) &&
        (!needle || [f.title, f.organization, f.category].some((t) => (t || '').toLowerCase().includes(needle)))
    )
    .sort((a, b) => position(a) - position(b));

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900">Live forms</h1>
          <p className="mt-1 text-sm text-slate-500">Government recruitment forms that students see on the website.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={onImport} className={btn.secondary}><Braces className="h-4 w-4" /> Import JSON</button>
          <button type="button" onClick={onCreate} className={btn.primary}><Plus className="h-4 w-4" /> New form</button>
        </div>
      </header>

      {!loading && forms.length > 0 && <PriorityForms forms={forms} priorityIds={priorityIds} onChange={onChangePriority} />}

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 scrollbar-none" role="tablist" aria-label="Filter forms">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={view === v.id}
            onClick={() => setView(v.id)}
            className={`-mb-px flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-semibold transition-colors ${view === v.id ? 'border-brand-600 text-brand-700' : 'border-transparent text-slate-500 hover:text-slate-900'}`}
          >
            {v.label}
            <span className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-xs tabular-nums ${view === v.id ? 'bg-brand-50 text-brand-700' : v.id === 'closing' && counts.closing > 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'}`}>
              {counts[v.id]}
            </span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="search" aria-label="Search forms" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by title or organisation" className={`${inputCls} !pl-10`} />
        </div>
        <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className={`${inputCls} sm:!w-52`}>
          <option value="all">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {!loading && places.size > 0 && (
        ranks ? (
          <div className="flex flex-col items-start justify-between gap-2 text-[13px] text-slate-600 sm:flex-row sm:items-center">
            <p>
              The number is the place in the list on the Live Forms page. Type a new one and press Enter<span className="hidden sm:inline">, or use the arrows</span>. <span className="font-semibold text-brand-700">Blue</span> numbers are set by you, grey ones follow the last date. Empty a box to undo it.
            </p>
            {rankedCount > 0 && <button type="button" onClick={clearRanks} className={btn.small}>Clear {rankedCount} {rankedCount === 1 ? 'number' : 'numbers'}</button>}
          </div>
        ) : (
          <p role="alert" className="text-[13px] font-medium text-rose-700">The saved order could not be read. Reload the page before you change it.</p>
        )
      )}

      {loading ? (
        <div className="space-y-3" aria-label="Loading forms">
          {[0, 1, 2].map((i) => <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-100" />)}
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-14 text-center">
          <p className="text-sm font-semibold text-slate-900">{forms.length === 0 ? 'No forms yet' : 'No forms match'}</p>
          <p className="mt-1 text-[13px] text-slate-500">{forms.length === 0 ? 'Post the first recruitment form to show it on the website.' : 'Try another word, category or tab.'}</p>
          {forms.length === 0 && <button type="button" onClick={onCreate} className={`${btn.primary} mt-4`}><Plus className="h-4 w-4" /> New form</button>}
        </div>
      ) : (
        // Without the anchor the page stays where it is when a form jumps to its new place
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 [overflow-anchor:none]">
          {shown.map((f) => {
            const look = getCategoryLook(f.category);
            const Icon = look.icon;
            const live = isLive(f);
            const status = getLiveFormLifecycleStatus(f);
            const isPriority = Boolean(priorityIds?.includes(f.id));
            const place = ranks ? places.get(f.id) : undefined;
            const progress = status.isClosed ? 100 : status.isUpcoming ? 0 : applicationWindowProgress(f) ?? 0;
            return (
              <li key={f.id} className="grid gap-x-5 gap-y-4 bg-white p-4 transition-colors hover:bg-slate-50/70 md:grid-cols-[minmax(0,1fr)_auto] xl:grid-cols-[minmax(0,1fr)_170px_auto_auto] xl:items-center">
                <div className="flex min-w-0 items-center gap-3.5">
                  {place ? (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <RankInput label={`Place of ${f.title} on the Live Forms page`} place={place} total={places.size} isSet={f.id in ranks!} onMove={(to) => move(f, to)} onClear={() => move(f, null)} />
                      <div className="hidden flex-col sm:flex">
                        <button type="button" disabled={place === 1} onClick={() => move(f, place - 1)} aria-label={`Move ${f.title} up`} title="Move up" className={arrow}><ChevronUp className="h-4 w-4" /></button>
                        <button type="button" disabled={place === places.size} onClick={() => move(f, place + 1)} aria-label={`Move ${f.title} down`} title="Move down" className={arrow}><ChevronDown className="h-4 w-4" /></button>
                      </div>
                    </div>
                  ) : (
                    <span aria-hidden className="w-12 shrink-0 text-center text-sm font-bold text-slate-300 sm:w-[74px] sm:pr-6">–</span>
                  )}
                  <span className={`hidden h-11 w-11 shrink-0 sm:flex items-center justify-center rounded-xl bg-gradient-to-br text-white ${look.tile}`}><Icon className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <button type="button" onClick={() => onEdit(f, 'general')} title={f.title} className="block max-w-full truncate text-left text-[15px] font-semibold text-slate-900 hover:text-brand-700">{f.title}</button>
                    <p className="truncate text-[13px] text-slate-500">{f.organization}{f.vacancies ? `, ${String(f.vacancies).replace(/\s*posts?$/i, '')} posts` : ''}</p>
                  </div>
                </div>

                <div className="min-w-0 md:col-start-1 md:row-start-2 xl:col-start-auto xl:row-start-auto">
                  <div className="flex items-baseline justify-between gap-2 text-[13px]">
                    <span className={`font-semibold ${status.isUrgent ? 'text-rose-700' : status.isClosed ? 'text-slate-500' : 'text-slate-800'}`}>{status.timeRemainingText || status.statusBadgeText}</span>
                    <span className="text-xs text-slate-500">{formatIndianDate(f.application_last_date)}</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${status.isUrgent ? 'bg-rose-500' : status.isClosed ? 'bg-slate-300' : 'bg-emerald-500'}`} style={{ width: `${status.isUpcoming ? 0 : Math.max(progress, 4)}%` }} />
                  </div>
                </div>

                <div className="flex items-center gap-1 md:col-start-2 md:row-start-2 md:justify-end xl:col-start-auto xl:row-start-auto">
                  {contentParts(f).map((part) => (
                    <button
                      key={part.pane}
                      type="button"
                      title={part.title}
                      aria-label={part.title}
                      onClick={() => onEdit(f, part.pane)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${part.isDone ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'border-dashed border-slate-300 text-slate-400 hover:border-brand-400 hover:text-brand-600'}`}
                    >
                      <part.icon className="h-4 w-4" />
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 md:col-start-2 md:row-start-1 md:justify-end xl:col-start-auto xl:row-start-auto">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={live}
                    onClick={() => onTogglePublication(f)}
                    title={live ? 'Hide from the website' : 'Show on the website'}
                    className="mr-1 inline-flex h-9 items-center gap-2 rounded-lg px-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <span className={`relative h-5 w-9 rounded-full transition-colors ${live ? 'bg-emerald-500' : 'bg-slate-300'}`}>
                      <span className={`absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${live ? 'translate-x-4' : ''}`} />
                    </span>
                    <span className="w-9 text-left">{live ? 'Live' : 'Draft'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={!priorityIds || (!isPriority && !(live && canStayOnTop(f)))}
                    onClick={() => priorityIds && onChangePriority(isPriority ? priorityIds.filter((id) => id !== f.id) : [...priorityIds, f.id])}
                    aria-pressed={isPriority}
                    aria-label={isPriority ? 'Remove from priority forms' : 'Make it a priority form'}
                    title={isPriority ? 'Remove from priority forms' : 'Make it a priority form, shown first to students'}
                    className={btn.icon}
                  >
                    <Star className={`h-4 w-4 ${isPriority ? 'fill-amber-400 text-amber-500' : ''}`} />
                  </button>
                  {live
                    ? <Link href={`/live-forms/${f.slug}`} target="_blank" title="Open on the website" className={btn.icon}><Eye className="h-4 w-4" /></Link>
                    : <span className="hidden w-9 xl:block" />}
                  <button type="button" onClick={() => onEdit(f, 'general')} title="Edit" className={btn.icon}><Pencil className="h-4 w-4" /></button>
                  <button type="button" onClick={() => onDelete(f)} title="Delete" className={btn.iconDanger}><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
