'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Activity, BookOpen, CheckCircle2, ChevronRight, Eye, FileText, Plus, RefreshCw, Upload } from 'lucide-react';
import type { LiveFormDocument, LiveFormExamGuide, LiveFormQuizConfig, LiveFormUpdateItem } from '@/lib/types';
import { supabase } from '@/lib/supabase/client';
import { examChoices, normalizeQuiz, quizHref, type PracticeExam } from '@/lib/live-forms/quizLink';
import { EditorCard, EmptyPane, Field, MoveButtons, SelectField, TextField, Toggle, btn, inputCls } from './editorUi';

const DOCUMENT_TYPES = [
  'Official Notification', 'Syllabus', 'Exam Notice', 'Corrigendum', 'Information Brochure', 'Admit Card Notice',
  'Answer Key Notice', 'Result Notice', 'Cut Off Notice', 'Sample Paper', 'Other',
];

/* ---------------------------------------------------------------- Documents */

export function DocumentsPane({ documents, uploadingIndex, onAdd, onChange, onMove, onRemove, onUpload, onPreview }: {
  documents: LiveFormDocument[];
  uploadingIndex: number | null;
  onAdd: () => void;
  onChange: (index: number, field: keyof LiveFormDocument, value: any) => void;
  onMove: (index: number, direction: 'up' | 'down') => void;
  onRemove: (index: number) => void;
  onUpload: (file: File, index: number) => void;
  onPreview: (document: LiveFormDocument) => void;
}) {
  const fileInputs = useRef<Record<number, HTMLInputElement | null>>({});

  return (
    <EditorCard
      id="ed-documents"
      title="Official documents"
      description="Notification, syllabus and notice PDFs that students can open on the page."
      action={documents.length > 0 && <button type="button" onClick={onAdd} className={btn.small}><Plus className="h-4 w-4" /> Add document</button>}
    >
      {documents.length === 0 ? (
        <EmptyPane icon={FileText} title="No documents yet" text="Start with the official notification. It is the first thing students look for.">
          <button type="button" onClick={onAdd} className={btn.primary}><Plus className="h-4 w-4" /> Add the notification</button>
        </EmptyPane>
      ) : (
        <div className="space-y-4">
          {documents.map((doc, i) => {
            const isUploading = uploadingIndex === i;
            return (
              <div key={doc.id || i} className="overflow-hidden rounded-xl border border-slate-200">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 py-1.5 pl-4 pr-1.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate text-[13px] font-semibold text-slate-800">{doc.title || `Document ${i + 1}`}</span>
                    {doc.storage_path && <span className="hidden items-center gap-1 text-xs font-medium text-emerald-700 sm:inline-flex"><CheckCircle2 className="h-3.5 w-3.5" /> File stored</span>}
                  </div>
                  <MoveButtons name={`document ${i + 1}`} isFirst={i === 0} isLast={i === documents.length - 1} onMove={(d) => onMove(i, d)} onRemove={() => onRemove(i)} />
                </div>

                <div className="space-y-4 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="file"
                      ref={(el) => { fileInputs.current[i] = el; }}
                      accept="application/pdf,image/webp,image/png,image/jpeg"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUpload(file, i);
                        e.target.value = '';
                      }}
                    />
                    <button type="button" className={btn.small} disabled={isUploading} onClick={() => fileInputs.current[i]?.click()}>
                      {isUploading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                      {isUploading ? 'Uploading' : doc.storage_path ? 'Replace file' : 'Upload PDF'}
                    </button>
                    {(doc.url || doc.storage_path) && (
                      <button type="button" className={btn.small} onClick={() => onPreview(doc)}><Eye className="h-4 w-4" /> Preview</button>
                    )}
                    {!doc.storage_path && <span className="text-xs text-slate-500">or paste a link below</span>}
                  </div>

                  <div className="grid gap-4 sm:grid-cols-[1.6fr_1fr]">
                    <TextField label="Title" value={doc.title} onChange={(v) => onChange(i, 'title', v)} placeholder="SSC CGL 2027 notification" />
                    <SelectField label="Type" value={doc.type} onChange={(v) => onChange(i, 'type', v)} options={DOCUMENT_TYPES} />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TextField label="Link to view" type="url" value={doc.url} onChange={(v) => onChange(i, 'url', v)} placeholder="https://" />
                    <TextField label="Link to download" type="url" value={doc.download_url || ''} onChange={(v) => onChange(i, 'download_url', v)} placeholder="Same as view" />
                  </div>
                  <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_1.4fr]">
                    <TextField label="File size" value={doc.file_size || ''} onChange={(v) => onChange(i, 'file_size', v)} placeholder="2.4 MB" />
                    <TextField label="Updated on" type="date" value={doc.updated_date || ''} onChange={(v) => onChange(i, 'updated_date', v)} />
                    <div className="flex h-11 items-center">
                      <Toggle checked={doc.is_verified ?? true} onChange={(v) => onChange(i, 'is_verified', v)} label="From the official website" />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </EditorCard>
  );
}

/* ------------------------------------------------------------------ Tracker */

// The words match the ones students see on the page.
const STATUS_OPTIONS = [
  { value: 'Not Released', label: 'Awaited' },
  { value: 'Upcoming', label: 'Upcoming' },
  { value: 'Released', label: 'Out' },
  { value: 'Closed', label: 'Closed' },
];

const STATUS_DOT: Record<string, string> = { Released: 'bg-emerald-500', Upcoming: 'bg-brand-500', Closed: 'bg-slate-500', 'Not Released': 'bg-slate-300' };

export function TrackerPane({ updates, onAdd, onLoadStandard, onChange, onMove, onRemove }: {
  updates: LiveFormUpdateItem[];
  onAdd: () => void;
  onLoadStandard: () => void;
  onChange: (index: number, field: keyof LiveFormUpdateItem, value: any) => void;
  onMove: (index: number, direction: 'up' | 'down') => void;
  onRemove: (index: number) => void;
}) {
  return (
    <EditorCard
      id="ed-updates"
      title="Recruitment tracker"
      description="Admit card, answer key, result and the other stages after applying."
      action={updates.length > 0 && <button type="button" onClick={onAdd} className={btn.small}><Plus className="h-4 w-4" /> Add stage</button>}
    >
      {updates.length === 0 ? (
        <EmptyPane icon={Activity} title="The tracker fills itself for now" text="With no stages here, the page builds the tracker from the dates you entered. Add stages when you want to control it yourself.">
          <button type="button" onClick={onLoadStandard} className={btn.primary}>Use the 10 standard stages</button>
          <button type="button" onClick={onAdd} className={btn.secondary}>Add one stage</button>
        </EmptyPane>
      ) : (
        <ol className="space-y-3">
          {updates.map((item, i) => (
            <li key={item.id || i} className="rounded-xl border border-slate-200">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 p-2 sm:flex">
                <span className={`ml-2 h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[item.status] ?? 'bg-slate-300'}`} />
                <input type="text" aria-label={`Stage ${i + 1} name`} value={item.stage} placeholder="Admit card" onChange={(e) => onChange(i, 'stage', e.target.value)} className={`${inputCls} !h-10 flex-1 !border-transparent !px-2 font-semibold hover:!border-slate-300 focus:!border-brand-500`} />
                {/* On a phone the status and date go below the name */}
                <div className="order-last col-span-3 flex gap-2 sm:order-none">
                <select aria-label={`Stage ${i + 1} status`} value={item.status} onChange={(e) => onChange(i, 'status', e.target.value)} className={`${inputCls} !h-10 !w-32 shrink-0`}>
                  {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
                <input type="text" aria-label={`Stage ${i + 1} date`} value={item.date_text || ''} placeholder="Date or month" onChange={(e) => onChange(i, 'date_text', e.target.value)} className={`${inputCls} !h-10 min-w-0 flex-1 sm:!w-44 sm:flex-none`} />
                </div>
                <MoveButtons name={item.stage || `stage ${i + 1}`} isFirst={i === 0} isLast={i === updates.length - 1} onMove={(d) => onMove(i, d)} onRemove={() => onRemove(i)} />
              </div>
              <details className="group border-t border-slate-100">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 [&::-webkit-details-marker]:hidden">
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-open:rotate-90" />
                  {item.link_url ? 'Button and link' : 'Add a button with a link'}
                </summary>
                <div className="grid gap-4 px-4 pb-4 pt-1 sm:grid-cols-[1.6fr_1fr]">
                  <TextField label="Link" type="url" value={item.link_url || ''} onChange={(v) => onChange(i, 'link_url', v)} placeholder="https://" />
                  <TextField label="Button text" value={item.action_label || ''} onChange={(v) => onChange(i, 'action_label', v)} placeholder="Download admit card" />
                </div>
              </details>
            </li>
          ))}
        </ol>
      )}
    </EditorCard>
  );
}

/* -------------------------------------------------------------------- Guide */

export function GuidePane({ guide, isUploading, onUpload, onChange, onDelete }: {
  guide: LiveFormExamGuide | null;
  isUploading: boolean;
  onUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onChange: (guide: LiveFormExamGuide) => void;
  onDelete: () => void;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const picker = <input type="file" accept="application/pdf" ref={fileInput} onChange={onUpload} className="hidden" />;

  return (
    <EditorCard id="ed-guide" title="TaiyariBook exam guide" description="Your own preparation PDF for this exam. Students can read it on the page or download it.">
      {picker}
      {!guide ? (
        <EmptyPane icon={BookOpen} title="No guide uploaded" text="PDF up to 25 MB.">
          <button type="button" disabled={isUploading} onClick={() => fileInput.current?.click()} className={btn.primary}>
            {isUploading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            {isUploading ? 'Uploading' : 'Upload PDF'}
          </button>
        </EmptyPane>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 pl-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-rose-600 ring-1 ring-slate-200"><FileText className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{guide.title}</p>
                <p className="text-xs text-slate-500">{[guide.file_size, guide.version].filter(Boolean).join(', ')}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={guide.file_url} target="_blank" rel="noopener noreferrer" className={btn.small}><Eye className="h-4 w-4" /> Open</a>
              <button type="button" disabled={isUploading} onClick={() => fileInput.current?.click()} className={btn.small}>{isUploading ? 'Uploading' : 'Replace'}</button>
              <button type="button" onClick={onDelete} className={btn.danger}>Delete</button>
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-[2fr_1fr]">
            <TextField label="Title" value={guide.title} onChange={(title) => onChange({ ...guide, title })} />
            <TextField label="Version" value={guide.version || ''} onChange={(version) => onChange({ ...guide, version })} placeholder="v1.0" />
          </div>
          <TextField label="What is inside" rows={3} value={guide.description || ''} onChange={(description) => onChange({ ...guide, description })} />
          <Toggle checked={guide.is_published} onChange={(is_published) => onChange({ ...guide, is_published })} label="Show on the page" />
        </>
      )}
    </EditorCard>
  );
}

/* --------------------------------------------------------------------- Quiz */

/** The exams that the practice page offers, with how many questions it can use for each. */
async function loadPracticeExams(): Promise<PracticeExam[]> {
  const { data, error } = await supabase.from('exams').select('id, slug, name').eq('active', true).order('name', { ascending: true });
  if (error) throw error;
  return Promise.all(
    (data ?? []).map(async ({ id, slug, name }) => {
      // Same questions as practice_plan() in the database: published, and not kept for a mock test
      const { count, error: countError } = await supabase
        .from('questions')
        .select('id', { count: 'exact', head: true })
        .eq('exam_id', id)
        .eq('status', 'published')
        .or('origin_type.is.null,origin_type.neq.mock');
      return { slug, name, questions: countError ? null : count };
    })
  );
}

export function QuizPane({ quiz, category, onChange }: {
  quiz: LiveFormQuizConfig;
  category: string;
  onChange: (quiz: LiveFormQuizConfig) => void;
}) {
  const [exams, setExams] = useState<PracticeExam[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    loadPracticeExams()
      .then((list) => { if (isCurrent) setExams(list); })
      .catch(() => { if (isCurrent) setHasFailed(true); });
    return () => { isCurrent = false; };
  }, []);

  const saved = quiz.exam_slug || '';
  const hasOwnPage = Boolean(normalizeQuiz(quiz).target_url);
  const choices = exams
    ? examChoices(exams, quiz, category)
    : { options: [{ value: saved, label: saved || (hasFailed ? 'Not loaded' : 'Loading exams') }], problem: hasFailed ? 'The exams could not be loaded. Close this section and open it again.' : null };

  const number = (value: string) => {
    const n = parseInt(value, 10);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  };
  return (
    <EditorCard
      id="ed-quiz"
      title="Practice quiz"
      description="A card on the page that sends students to practice questions."
      action={<Toggle checked={quiz.enabled} onChange={(enabled) => onChange({ ...quiz, enabled })} label={quiz.enabled ? 'Shown on the page' : 'Hidden'} />}
    >
      <div className={`space-y-5 ${quiz.enabled ? '' : 'opacity-60'}`}>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField label="Heading" value={quiz.title || ''} onChange={(title) => onChange({ ...quiz, title })} placeholder="Test Your Preparation" />
          <TextField label="Line below it" value={quiz.subtitle || ''} onChange={(subtitle) => onChange({ ...quiz, subtitle })} placeholder="How well do you know this recruitment?" />
        </div>
        <Field label="Exam" hint={hasOwnPage ? 'Not used, because another page is set below.' : 'Practice exams on the website.'} warning={quiz.enabled && !hasOwnPage ? choices.problem ?? undefined : undefined}>
          {(props) => (
            <select {...props} value={saved} disabled={!exams} onChange={(e) => onChange({ ...quiz, exam_slug: e.target.value })} className={inputCls}>
              {choices.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          )}
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Questions">
            {(props) => <input {...props} type="number" min={1} value={quiz.questions_count ?? ''} placeholder="10" onChange={(e) => onChange({ ...quiz, questions_count: number(e.target.value) })} className={inputCls} />}
          </Field>
          <Field label="Minutes">
            {(props) => <input {...props} type="number" min={1} value={quiz.duration_minutes ?? ''} placeholder="15" onChange={(e) => onChange({ ...quiz, duration_minutes: number(e.target.value) })} className={inputCls} />}
          </Field>
        </div>
        <TextField
          label="Open a different page"
          value={quiz.target_url || ''}
          onChange={(target_url) => onChange({ ...quiz, target_url })}
          placeholder={quizHref({ exam_slug: quiz.exam_slug }, category)}
          hint="Leave empty to open practice questions for this exam."
        />
      </div>
    </EditorCard>
  );
}
