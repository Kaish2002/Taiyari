'use client';

import React, { useRef, useState } from 'react';
import { ClipboardPaste, FileText, Loader2, PencilLine, Upload } from 'lucide-react';
import { Exam, ExamSection } from '@/lib/types';
import type { TaxonomyStageNode, TaxonomyTopicNode } from '@/lib/pyq/taxonomyResolver';
import type { ImportTarget } from '@/lib/utils/bulkImporter';
import { SubjectPrefixes } from './SubjectPrefixes';

export interface PaperDetails {
  title: string;
  year: string;
  shift: string;
  tier: string;
}

interface UploadSetupProps {
  exams: Exam[];
  examId: string;
  onExamChange: (id: string) => void;
  /** The set, test or bank page already fixed the exam. */
  examLocked: boolean;

  stages: TaxonomyStageNode[];
  sections: ExamSection[];
  topics: TaxonomyTopicNode[];
  loadingSubjects: boolean;
  stageId: string;
  onStageChange: (id: string) => void;
  sectionId: string;
  onSectionChange: (id: string) => void;
  topicId: string;
  onTopicChange: (id: string) => void;
  onPrefixSaved: () => Promise<void> | void;

  target: ImportTarget;
  onTargetChange: (target: ImportTarget) => void;
  /** Uploading into a set or test that already exists. */
  existingTargetTitle?: string;
  containerName: string;
  onContainerNameChange: (name: string) => void;
  paper: PaperDetails;
  onPaperChange: (paper: PaperDetails) => void;

  /** What is still missing before questions can be added. */
  blocker: string | null;
  progress: string | null;
  error: string | null;
  onFile: (file: File) => void;
  onPaste: (text: string) => void;
  onType: () => void;
}

const field = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 disabled:bg-slate-100';
const label = 'block mb-1 text-sm font-semibold text-slate-700';

function Step({ number, title, hint, children }: { number: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
      <div>
        <h3 className="text-base font-extrabold text-slate-900">
          {number}. {title}
        </h3>
        {hint && <p className="mt-0.5 text-sm text-slate-500">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Choice({ name, checked, onChange, title, hint }: { name: string; checked: boolean; onChange: () => void; title: string; hint: string }) {
  return (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${
        checked ? 'border-brand-600 bg-brand-50/60' : 'border-slate-200 hover:border-slate-300'
      }`}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-1" />
      <span>
        <span className="block text-sm font-bold text-slate-900">{title}</span>
        <span className="block text-sm text-slate-500">{hint}</span>
      </span>
    </label>
  );
}

export function UploadSetup(props: UploadSetupProps) {
  const { sections, stages, topics, stageId, sectionId, topicId, target, paper, blocker, progress } = props;
  const fileInput = useRef<HTMLInputElement>(null);
  const [isPasting, setIsPasting] = useState(false);
  const [pasted, setPasted] = useState('');
  const [isOver, setIsOver] = useState(false);

  const stageName = (section: ExamSection) => stages.find((s) => s.id === section.stage_id)?.name || '';
  const shownSections = sections.filter((s) => !stageId || !s.stage_id || s.stage_id === stageId);
  const sectionTopics = topics.filter((t) => t.section_id === sectionId);
  const parentName = (topic: TaxonomyTopicNode) => sectionTopics.find((t) => t.id === topic.parent_topic_id)?.name;
  const isBusy = Boolean(progress);
  const canAdd = !blocker && !isBusy;
  const lastStep = props.existingTargetTitle ? 2 : 3;

  return (
    <div className="space-y-5">
      <Step number={1} title="Choose the exam">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="upload-exam" className={label}>Exam</label>
            <select
              id="upload-exam"
              value={props.examId}
              onChange={(e) => props.onExamChange(e.target.value)}
              disabled={props.examLocked || isBusy}
              className={field}
            >
              <option value="">Select an exam</option>
              {props.exams.map((exam) => (
                <option key={exam.id} value={exam.id}>{exam.name}</option>
              ))}
            </select>
          </div>
          {stages.length > 0 && (
            <div>
              <label htmlFor="upload-stage" className={label}>Stage</label>
              <select id="upload-stage" value={stageId} onChange={(e) => props.onStageChange(e.target.value)} disabled={isBusy} className={field}>
                <option value="">Select a stage</option>
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          )}
          {sections.length > 0 && (
            <div>
              <label htmlFor="upload-subject" className={label}>Subject</label>
              <select id="upload-subject" value={sectionId} onChange={(e) => props.onSectionChange(e.target.value)} disabled={isBusy} className={field}>
                <option value="">Find it for each question</option>
                {shownSections.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}{!stageId && stageName(s) ? ` (${stageName(s)})` : ''}</option>
                ))}
              </select>
            </div>
          )}
          {sectionId && sectionTopics.length > 0 && (
            <div>
              <label htmlFor="upload-topic" className={label}>Topic</label>
              <select id="upload-topic" value={topicId} onChange={(e) => props.onTopicChange(e.target.value)} disabled={isBusy} className={field}>
                <option value="">Find it for each question</option>
                {sectionTopics.map((t) => (
                  <option key={t.id} value={t.id}>{parentName(t) ? `${parentName(t)} > ` : ''}{t.name}</option>
                ))}
              </select>
            </div>
          )}
        </div>
        {props.loadingSubjects && <p className="text-sm text-slate-500">Loading subjects...</p>}
        {props.examId && !props.loadingSubjects && sections.length === 0 && (
          <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            This exam has no subjects yet. Add them under Exams & Taxonomy so questions can be sorted and numbered.
          </p>
        )}
        <SubjectPrefixes sections={shownSections} stageName={stageName} onSaved={props.onPrefixSaved} />
      </Step>

      {!props.existingTargetTitle && (
        <Step number={2} title="What are you uploading?">
          <div className="grid gap-3 sm:grid-cols-2">
            <Choice
              name="upload-kind"
              checked={target === 'pyq'}
              onChange={() => props.onTargetChange('pyq')}
              title="Previous year paper (PYQ)"
              hint="Questions from a real exam. They are marked as PYQ."
            />
            <Choice
              name="upload-kind"
              checked={target !== 'pyq'}
              onChange={() => props.onTargetChange('bank')}
              title="New questions"
              hint="Your own or other practice questions."
            />
          </div>

          {target === 'pyq' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="paper-year" className={label}>Exam year</label>
                <input id="paper-year" inputMode="numeric" maxLength={4} value={paper.year} onChange={(e) => props.onPaperChange({ ...paper, year: e.target.value.replace(/\D/g, '') })} placeholder="e.g. 2024" className={field} />
              </div>
              <div>
                <label htmlFor="paper-shift" className={label}>Shift or set (optional)</label>
                <input id="paper-shift" value={paper.shift} onChange={(e) => props.onPaperChange({ ...paper, shift: e.target.value })} placeholder="e.g. Shift 1" className={field} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="paper-title" className={label}>Paper name</label>
                <input id="paper-title" value={paper.title} onChange={(e) => props.onPaperChange({ ...paper, title: e.target.value })} className={field} />
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="upload-target" className={label}>Save to</label>
                <select id="upload-target" value={target} onChange={(e) => props.onTargetChange(e.target.value as ImportTarget)} className={field}>
                  <option value="bank">Question bank</option>
                  <option value="practice_set">Question bank and a new practice set</option>
                  <option value="mock_test">Question bank and a new mock test</option>
                </select>
              </div>
              {target !== 'bank' && (
                <div>
                  <label htmlFor="container-name" className={label}>{target === 'mock_test' ? 'Mock test name' : 'Practice set name'}</label>
                  <input id="container-name" value={props.containerName} onChange={(e) => props.onContainerNameChange(e.target.value)} className={field} />
                </div>
              )}
            </div>
          )}
        </Step>
      )}

      <Step
        number={lastStep}
        title="Add the questions"
        hint="You check every question before anything is saved."
      >
        {isBusy ? (
          <div role="status" className="flex flex-col items-center gap-3 rounded-2xl bg-slate-50 p-10 text-center">
            <Loader2 className="h-7 w-7 animate-spin text-brand-600" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-800">{progress}</p>
            <p className="text-sm text-slate-500">Keep this page open.</p>
          </div>
        ) : (
          <>
            <button
              type="button"
              disabled={!canAdd}
              onClick={() => fileInput.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsOver(true);
              }}
              onDragLeave={() => setIsOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsOver(false);
                if (canAdd && e.dataTransfer.files[0]) props.onFile(e.dataTransfer.files[0]);
              }}
              className={`flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center disabled:cursor-not-allowed disabled:opacity-60 ${
                isOver && canAdd ? 'border-brand-600 bg-brand-50' : 'border-slate-300 bg-slate-50 enabled:hover:border-brand-500'
              }`}
            >
              <Upload className="h-6 w-6 text-brand-600" aria-hidden="true" />
              <span className="text-sm font-bold text-slate-900">Choose a file or drop it here</span>
              <span className="text-sm text-slate-500">PDF (read by AI), JSON, CSV, or ZIP with images</span>
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.json,.csv,.zip"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                // The same file can be chosen again after a problem
                e.target.value = '';
                if (file) props.onFile(file);
              }}
            />
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={!canAdd} onClick={props.onType} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
                <PencilLine className="h-4 w-4" aria-hidden="true" /> Type questions
              </button>
              <button type="button" disabled={!canAdd} onClick={() => setIsPasting(!isPasting)} aria-expanded={isPasting} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 disabled:opacity-50">
                <ClipboardPaste className="h-4 w-4" aria-hidden="true" /> Paste JSON or CSV
              </button>
            </div>
            {isPasting && canAdd && (
              <div className="space-y-2">
                <label htmlFor="pasted-questions" className="sr-only">Questions as JSON or CSV</label>
                <textarea id="pasted-questions" rows={8} value={pasted} onChange={(e) => setPasted(e.target.value)} className={`${field} font-mono`} />
                <button type="button" disabled={!pasted.trim()} onClick={() => props.onPaste(pasted)} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
                  Read these questions
                </button>
              </div>
            )}
          </>
        )}
        {blocker && !isBusy && (
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <FileText className="h-4 w-4" aria-hidden="true" /> {blocker}
          </p>
        )}
        {props.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">{props.error}</p>}
      </Step>
    </div>
  );
}
