'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { MAX_PAPER_PDF_BYTES, paperPdfKinds, type PaperPdfKind } from '@/lib/pyq/paperPdfs';

export interface EditablePaper {
  id: string;
  title: string;
  year: number | null;
  shift: string | null;
  tier: string | null;
  allow_download: boolean;
  question_pdf_path: string | null;
  question_pdf_path_hi: string | null;
  exam_date: string | null;
  pdf_storage_path: string | null;
  exam: { id: string } | null;
}

const field = 'min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900';
const FILES: Array<{ kind: PaperPdfKind; label: string; hint: string }> = [
  { kind: 'paper', label: 'PDF without solutions', hint: 'Only the question paper' },
  { kind: 'paper_hi', label: 'Hindi PDF without solutions', hint: 'Only if Hindi is a separate PDF, as for SSC' },
  { kind: 'solved', label: 'PDF with solutions', hint: 'The paper with answers and solutions' },
];

export async function paperApi(body: Record<string, unknown>) {
  const res = await fetch('/api/admin/pyq/papers', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!data?.success) throw new Error(data?.error || 'No connection. Check your internet and try again.');
  return data;
}

/** Sends the file straight to storage: papers are often bigger than the site itself accepts. */
async function sendPdf(id: string, kind: PaperPdfKind, file: File) {
  const { path, token } = await paperApi({ action: 'upload', id, kind, size: file.size });
  const { error } = await supabase.storage.from('documents').uploadToSignedUrl(path, token, file, { contentType: 'application/pdf' });
  if (error) throw new Error(`"${file.name}" could not be uploaded: ${error.message}`);
  await paperApi({ action: 'attach', id, kind, path });
}

function Field({ label, children }: { label: string; children: (id: string) => React.ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-slate-800">{label}</label>
      {children(id)}
    </div>
  );
}

/** Adds a paper with its PDFs, or changes one. */
export function PyqPaperForm({ paper, onClose, onSaved }: { paper: EditablePaper | null; onClose: () => void; onSaved: (message: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [exams, setExams] = useState<Array<{ id: string; name: string }>>([]);
  // Kept after a failed upload, so trying again does not add the paper twice
  const [id, setId] = useState(paper?.id);
  const [examId, setExamId] = useState(paper?.exam?.id || '');
  const [title, setTitle] = useState(paper?.title || '');
  const [year, setYear] = useState(paper?.year ? String(paper.year) : '');
  const [shift, setShift] = useState(paper?.shift || '');
  const [tier, setTier] = useState(paper?.tier || '');
  const [examDate, setExamDate] = useState(paper?.exam_date || '');
  const [allowDownload, setAllowDownload] = useState(paper ? paper.allow_download : true);
  const [files, setFiles] = useState<Partial<Record<PaperPdfKind, File>>>({});
  const [present, setPresent] = useState<PaperPdfKind[]>(paper ? paperPdfKinds(paper) : []);
  const [step, setStep] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    dialog.current?.showModal();
    supabase.from('exams').select('id, name').order('name').then(({ data, error: err }) => {
      if (err) setError('The exams could not be loaded. Close this window and try again.');
      setExams(data || []);
    });
  }, []);

  const choose = (kind: PaperPdfKind, file: File | undefined) => {
    setError('');
    if (file && file.size > MAX_PAPER_PDF_BYTES) return setError(`"${file.name}" is bigger than 50 MB. Compress it first.`);
    if (file && !/\.pdf$/i.test(file.name)) return setError(`"${file.name}" is not a PDF.`);
    setFiles((f) => ({ ...f, [kind]: file }));
  };

  const removePdf = async (kind: PaperPdfKind) => {
    if (!window.confirm('Remove this PDF from the paper?')) return;
    setError('');
    setStep('Removing the PDF...');
    try {
      await paperApi({ action: 'detach', id, kind });
      setPresent((p) => p.filter((k) => k !== kind));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The PDF could not be removed.');
    }
    setStep('');
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!Object.values(files).some(Boolean) && present.length === 0 && !paper) return setError('Choose at least one PDF.');
    try {
      setStep('Saving...');
      const saved = await paperApi({ action: 'save', id, exam_id: examId, title, year: Number(year), shift, tier, exam_date: examDate, allow_download: allowDownload });
      setId(saved.id);
      for (const { kind, label } of FILES) {
        const file = files[kind];
        if (!file) continue;
        setStep(`Uploading the ${label}...`);
        await sendPdf(saved.id, kind, file);
        setPresent((p) => [...new Set([...p, kind])]);
        setFiles((f) => ({ ...f, [kind]: undefined }));
      }
      onSaved(paper ? `${title} was saved.` : `${title} was added as a draft. Look at it, then press Publish.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The paper could not be saved.');
      setStep('');
    }
  };

  const isBusy = Boolean(step);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="paper-form-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!isBusy) onClose();
      }}
      className="w-[min(40rem,calc(100vw-1.5rem))] rounded-3xl p-0 text-slate-900 backdrop:bg-slate-900/60"
    >
      <form onSubmit={save} className="space-y-5 p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <h2 id="paper-form-title" className="font-display text-xl font-bold">{paper ? 'Change paper' : 'Add a PYQ paper'}</h2>
          <button type="button" aria-label="Close" disabled={isBusy} onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-100"><X className="h-5 w-5" aria-hidden="true" /></button>
        </div>
        <Field label="Title">{(f) => <input id={f} required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="NEET UG 2024 question paper" className={field} />}</Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Exam">
            {(f) => (
              <select id={f} required value={examId} onChange={(e) => setExamId(e.target.value)} className={field}>
                <option value="">Choose the exam</option>
                {exams.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
            )}
          </Field>
          <Field label="Year">{(f) => <input id={f} required inputMode="numeric" pattern="[0-9]{4}" title="Four digits, for example 2024" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2024" className={field} />}</Field>
          <Field label="Stage or tier (optional)">{(f) => <input id={f} maxLength={50} value={tier} onChange={(e) => setTier(e.target.value)} placeholder="Tier 1" className={field} />}</Field>
          <Field label="Shift or code (optional)">{(f) => <input id={f} maxLength={50} value={shift} onChange={(e) => setShift(e.target.value)} placeholder="Shift 1" className={field} />}</Field>
          <Field label="Exam date (needed for SSC shifts)">{(f) => <input id={f} type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className={field} />}</Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {FILES.map(({ kind, label, hint }) => (
            <div key={kind} className="space-y-2 rounded-2xl border border-slate-300 p-4">
              <Field label={label}>
                {(f) => (
                  <>
                    <p className="mb-2 text-sm text-slate-600">{present.includes(kind) ? 'Uploaded. Choose a file to replace it.' : hint}</p>
                    <input id={f} type="file" accept="application/pdf,.pdf" disabled={isBusy} onChange={(e) => choose(kind, e.target.files?.[0])} className="w-full text-sm file:mr-3 file:min-h-10 file:rounded-xl file:border-0 file:bg-slate-900 file:px-4 file:text-sm file:font-bold file:text-white" />
                  </>
                )}
              </Field>
              {present.includes(kind) && (
                <button type="button" disabled={isBusy} onClick={() => removePdf(kind)} className="min-h-10 text-sm font-semibold text-rose-700 underline">Remove this PDF</button>
              )}
            </div>
          ))}
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-800">What students can do with the PDFs</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { value: true, label: 'Read online and download' },
              { value: false, label: 'Read online only' },
            ].map((o) => (
              <label key={o.label} className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 text-sm font-semibold ${allowDownload === o.value ? 'border-brand-600 bg-brand-50' : 'border-slate-300'}`}>
                <input type="radio" name="download" checked={allowDownload === o.value} onChange={() => setAllowDownload(o.value)} className="h-4 w-4 accent-brand-600" />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">{error}</p>}
        <button type="submit" disabled={isBusy} className="min-h-12 w-full rounded-xl bg-brand-600 px-5 text-base font-bold text-white hover:bg-brand-700 disabled:opacity-60">
          {step || (paper ? 'Save' : 'Add paper')}
        </button>
      </form>
    </dialog>
  );
}
