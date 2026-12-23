'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Activity, ArrowLeft, BookOpen, Brain, CalendarDays, Check, CircleAlert, Eye, FileText, GraduationCap, Info, Layers, Link2, TrendingUp, TriangleAlert, X,
} from 'lucide-react';
import type { LiveForm } from '@/lib/types';
import type { EditorIssue, EditorSection } from '@/lib/live-forms/editorChecks';
import { FormTicket } from '@/components/live-forms/FormTickets';
import { LiveFormDetailClient } from '@/components/live-forms/LiveFormDetailClient';
import { Toggle, btn } from './editorUi';
import type { EditorPane } from './LiveFormsTable';

const DETAIL_SECTIONS: { id: EditorSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'basics', label: 'Basics', icon: Info },
  { id: 'dates', label: 'Dates', icon: CalendarDays },
  { id: 'eligibility', label: 'Eligibility and fee', icon: GraduationCap },
  { id: 'selection', label: 'Selection and exam', icon: Layers },
  { id: 'links', label: 'Official links', icon: Link2 },
];

const EXTRA_PANES: { id: Exclude<EditorPane, 'general'>; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'documents', label: 'Documents', icon: FileText },
  { id: 'updates', label: 'Tracker', icon: Activity },
  { id: 'cutoffs', label: 'Cutoffs', icon: TrendingUp },
  { id: 'guide', label: 'Exam guide', icon: BookOpen },
  { id: 'quiz', label: 'Practice quiz', icon: Brain },
];

interface EditorShellProps {
  title: string;
  isEditing: boolean;
  /** Whether the saved row is public now. False for a new form. */
  isLiveNow: boolean;
  hasChanges: boolean;
  saving: boolean;
  pane: EditorPane;
  onPaneChange: (pane: EditorPane) => void;
  issues: EditorIssue[];
  hasTriedSaving: boolean;
  /** How many items each extra pane holds. */
  counts: Record<Exclude<EditorPane, 'general'>, number>;
  isSectionFilled: (section: EditorSection) => boolean;
  previewForm: LiveForm;
  /** Whether the form stays on top of the Live Forms page. Null when the saved list could not be read. */
  isPriority: boolean | null;
  onPriorityChange: (isPriority: boolean) => void;
  onClose: () => void;
  onSave: (status: 'published' | 'draft') => void;
  children: React.ReactNode;
}

export function EditorShell({
  title, isEditing, isLiveNow, hasChanges, saving, pane, onPaneChange, issues, hasTriedSaving, counts, isSectionFilled, previewForm, isPriority, onPriorityChange, onClose, onSave, children,
}: EditorShellProps) {
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [section, setSection] = useState<EditorSection>('basics');
  const scroller = useRef<HTMLDivElement>(null);
  const jumpTo = useRef<string | null>(null);

  const blocking = issues.filter((i) => i.level !== 'warning');
  const warnings = issues.filter((i) => i.level === 'warning');

  // The page behind must not scroll while the editor covers it.
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, []);

  // Closing the tab or reloading would lose the changes.
  useEffect(() => {
    if (!hasChanges) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasChanges]);

  const reveal = (elementId: string) => {
    const el = document.getElementById(elementId);
    if (!el) return;
    el.scrollIntoView({ block: elementId === 'ed-basics' ? 'end' : 'center' });
    el.focus({ preventScroll: true });
  };

  // A jump into another pane waits until that pane is on the page.
  useEffect(() => {
    if (jumpTo.current) {
      const target = jumpTo.current;
      jumpTo.current = null;
      if (target.startsWith('section:')) document.getElementById(target.slice(8))?.scrollIntoView({ block: 'start' });
      else reveal(target);
    } else {
      scroller.current?.scrollTo({ top: 0 });
    }
  }, [pane]);

  const goTo = (target: string, nextPane: EditorPane) => {
    if (nextPane === pane) {
      if (target.startsWith('section:')) document.getElementById(target.slice(8))?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      else reveal(target);
      return;
    }
    jumpTo.current = target;
    onPaneChange(nextPane);
  };

  const openSection = (id: EditorSection) => {
    setSection(id);
    goTo(`section:ed-${id}`, 'general');
  };

  const openIssue = (issue: EditorIssue) => {
    if (issue.section === 'documents') return goTo('ed-documents', 'documents');
    setSection(issue.section);
    goTo(issue.field === 'eligibility' ? 'ed-eligibility-text' : `ed-${issue.field}`, 'general');
  };

  // Mark the section that is being read.
  const onScroll = () => {
    if (pane !== 'general' || !scroller.current) return;
    const top = scroller.current.getBoundingClientRect().top + 120;
    const passed = DETAIL_SECTIONS.filter((s) => (document.getElementById(`ed-${s.id}`)?.getBoundingClientRect().top ?? Infinity) <= top);
    setSection(passed.length ? passed[passed.length - 1].id : 'basics');
  };

  const railItem = (isActive: boolean) =>
    `flex h-10 shrink-0 items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold transition-colors lg:w-full ${isActive ? 'bg-white text-brand-700 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:bg-white/70 hover:text-slate-900'}`;

  const issueRow = (issue: EditorIssue) => (
    <li key={`${issue.section}-${issue.field}-${issue.message}`}>
      <button type="button" onClick={() => openIssue(issue)} className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] leading-snug text-slate-700 hover:bg-slate-50">
        {issue.level === 'warning' ? <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" /> : <span className={`mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full border-2 ${hasTriedSaving ? 'border-rose-500' : 'border-slate-300'}`} />}
        {issue.message}
      </button>
    </li>
  );

  const sidePanel = (
    <div className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
          {blocking.length === 0 ? <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white"><Check className="h-3 w-3" strokeWidth={3} /></span> : <CircleAlert className={`h-5 w-5 ${hasTriedSaving ? 'text-rose-500' : 'text-slate-400'}`} />}
          {blocking.length === 0 ? 'Ready to publish' : `${blocking.length} left before publishing`}
        </h2>
        {blocking.length > 0 && <ul className="-mx-2 mt-2">{blocking.map(issueRow)}</ul>}
        {warnings.length > 0 && (
          <>
            <h3 className="mt-3 border-t border-slate-100 pt-3 text-xs font-semibold text-slate-500">Worth checking</h3>
            <ul className="-mx-2 mt-1">{warnings.map(issueRow)}</ul>
          </>
        )}
        {isPriority !== null && (
          <div className="mt-3 border-t border-slate-100 pt-4">
            <Toggle checked={isPriority} onChange={onPriorityChange} label="Priority form" description="Shown first on the Live Forms page" />
          </div>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[13px] font-semibold text-slate-500">Ticket on the Live Forms page</h2>
        </div>
        {/* The real ticket from the phone view, only to look at: its links would leave the editor and lose the changes. */}
        {previewForm.application_last_date ? (
          <ul inert className="pointer-events-none select-none rounded-2xl bg-brand-100 p-3">
            <FormTicket form={previewForm} isSaved={false} onToggleBookmark={() => {}} />
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center text-[13px] text-slate-500">Add the last date to see the ticket.</p>
        )}
      </section>
    </div>
  );

  return (
    <div role="dialog" aria-modal="true" aria-label={isEditing ? `Edit ${title}` : 'New live form'} className="fixed inset-0 z-50 flex flex-col bg-slate-100">
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-3 sm:gap-3 sm:px-5">
        <button type="button" onClick={onClose} className={btn.icon} aria-label="Close the editor"><ArrowLeft className="h-5 w-5" /></button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-base font-bold text-slate-900">{title || 'New live form'}</h1>
          <p className="flex items-center gap-1.5 text-xs text-slate-500">
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${isLiveNow ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            <span className="truncate">{hasChanges && isEditing ? 'Unsaved changes' : isLiveNow ? 'Live on the website' : isEditing ? 'Draft' : 'Not saved yet'}</span>
          </p>
        </div>
        <button type="button" onClick={() => setIsPreviewing(true)} className={btn.ghost} aria-label="Preview the page"><Eye className="h-4 w-4" /> <span className="hidden sm:inline">Preview</span></button>
        <button type="button" disabled={saving} onClick={() => onSave('draft')} className={`${btn.secondary} hidden sm:inline-flex`}>{isLiveNow ? 'Move to draft' : 'Save draft'}</button>
        <button type="button" disabled={saving} onClick={() => onSave('published')} className={btn.primary}>{saving ? 'Saving' : isLiveNow ? 'Update' : 'Publish'}</button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <nav aria-label="Form sections" className="flex shrink-0 gap-1 overflow-x-auto border-b border-slate-200 bg-slate-100 px-3 py-2 scrollbar-none lg:w-60 lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r lg:px-4 lg:py-6">
          <p className="hidden px-3 pb-1 text-xs font-semibold text-slate-500 lg:block">Form details</p>
          {DETAIL_SECTIONS.map((s) => {
            const isActive = pane === 'general' && section === s.id;
            const needsWork = blocking.some((i) => i.section === s.id);
            const isDone = !needsWork && isSectionFilled(s.id);
            return (
              <button key={s.id} type="button" aria-current={isActive ? 'step' : undefined} onClick={() => openSection(s.id)} className={railItem(isActive)}>
                <s.icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-brand-600' : 'text-slate-400'}`} />
                <span className="flex-1 whitespace-nowrap text-left">{s.label}</span>
                {isDone ? <Check className="h-4 w-4 text-emerald-600" strokeWidth={2.5} aria-label="Done" /> : needsWork && hasTriedSaving ? <span className="h-2 w-2 rounded-full bg-rose-500" aria-label="Needs attention" /> : null}
              </button>
            );
          })}
          <p className="hidden px-3 pb-1 pt-5 text-xs font-semibold text-slate-500 lg:block">More for the page</p>
          {EXTRA_PANES.map((p) => {
            const isActive = pane === p.id;
            return (
              <button key={p.id} type="button" aria-current={isActive ? 'step' : undefined} onClick={() => onPaneChange(p.id)} className={railItem(isActive)}>
                <p.icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-brand-600' : 'text-slate-400'}`} />
                <span className="flex-1 whitespace-nowrap text-left">{p.label}</span>
                {p.id === 'quiz' ? <span className="text-xs font-medium text-slate-500">{counts.quiz ? 'On' : 'Off'}</span> : counts[p.id] > 0 && <span className="rounded-full bg-slate-200 px-1.5 text-xs font-semibold tabular-nums text-slate-700">{counts[p.id]}</span>}
              </button>
            );
          })}
        </nav>

        <div ref={scroller} onScroll={onScroll} className="min-h-0 flex-1 overflow-y-auto">
          <div className={`mx-auto grid gap-6 px-3 py-5 sm:px-6 lg:py-6 ${pane === 'cutoffs' ? 'max-w-6xl' : 'max-w-6xl xl:grid-cols-[minmax(0,1fr)_320px]'}`}>
            <div className="min-w-0">{children}</div>
            {pane !== 'cutoffs' && <aside className="min-w-0 xl:sticky xl:top-6 xl:self-start">{sidePanel}</aside>}
          </div>
          <div className="px-3 pb-6 sm:hidden">
            <button type="button" disabled={saving} onClick={() => onSave('draft')} className={`${btn.secondary} w-full`}>{isLiveNow ? 'Move to draft' : 'Save draft'}</button>
          </div>
        </div>
      </div>

      {isPreviewing && (
        <div role="dialog" aria-modal="true" aria-label="Page preview" className="fixed inset-0 z-[60] flex flex-col bg-white">
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 bg-slate-900 px-4 text-white">
            <p className="min-w-0 truncate text-sm font-semibold">Preview <span className="font-normal text-slate-400">of what you have typed. Nothing is saved or published yet.</span></p>
            <button type="button" onClick={() => setIsPreviewing(false)} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-[13px] font-semibold hover:bg-white/20"><X className="h-4 w-4" /> Close</button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <LiveFormDetailClient slug={previewForm.slug} initialForm={previewForm} isPreview />
          </div>
        </div>
      )}
    </div>
  );
}
