'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { joinPairs, joinSteps, listSteps, parsePairs, type PairKind, type PairRow } from '@/lib/live-forms/formText';

/* Shared look of the live form editor: one input style, one button set, one card. */

export const inputCls =
  'w-full h-11 px-3.5 rounded-xl border border-slate-300 bg-white text-base sm:text-sm text-slate-900 placeholder:text-slate-400 transition-shadow hover:border-slate-400 focus:outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:bg-rose-50/40 disabled:bg-slate-50 disabled:text-slate-400';

export const textareaCls = inputCls.replace('h-11 px-3.5', 'min-h-[88px] px-3.5 py-2.5 leading-relaxed');

const btnBase =
  'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/25 disabled:opacity-50 disabled:pointer-events-none';

export const btn = {
  primary: `${btnBase} h-10 px-4 text-sm bg-brand-600 text-white hover:bg-brand-700 shadow-sm`,
  secondary: `${btnBase} h-10 px-4 text-sm bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 hover:border-slate-400`,
  ghost: `${btnBase} h-10 px-3 text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900`,
  small: `${btnBase} h-9 px-3 text-[13px] bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 hover:border-slate-400`,
  danger: `${btnBase} h-9 px-3 text-[13px] bg-white text-rose-700 border border-rose-200 hover:bg-rose-50`,
  icon: `${btnBase} h-9 w-9 text-slate-500 hover:bg-slate-100 hover:text-slate-900`,
  iconDanger: `${btnBase} h-9 w-9 text-slate-400 hover:bg-rose-50 hover:text-rose-600`,
};

interface FieldProps {
  /** Also the element that a "fix this" link scrolls to. */
  id?: string;
  label: string;
  required?: boolean;
  hint?: React.ReactNode;
  error?: string;
  warning?: string;
  className?: string;
  children: (props: { id: string; 'aria-invalid'?: boolean; 'aria-describedby'?: string }) => React.ReactNode;
}

export function Field({ id, label, required, hint, error, warning, className = '', children }: FieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const noteId = `${inputId}-note`;
  const note = error || warning || hint;
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={inputId} className="mb-1.5 block text-[13px] font-semibold text-slate-700">
        {label}
        {required && <span className="text-rose-600" aria-hidden="true"> *</span>}
        {required && <span className="sr-only"> (required)</span>}
      </label>
      {children({ id: inputId, 'aria-invalid': error ? true : undefined, 'aria-describedby': note ? noteId : undefined })}
      {note && (
        <p id={noteId} className={`mt-1.5 text-xs leading-relaxed ${error ? 'font-medium text-rose-700' : warning ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

interface TextFieldProps extends Omit<FieldProps, 'children'> {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: 'text' | 'url' | 'date' | 'number';
  rows?: number;
}

export function TextField({ value, onChange, placeholder, type = 'text', rows, ...field }: TextFieldProps) {
  return (
    <Field {...field}>
      {(props) =>
        rows ? (
          <textarea {...props} rows={rows} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={textareaCls} />
        ) : (
          <input {...props} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={inputCls} />
        )
      }
    </Field>
  );
}

export function SelectField({ value, onChange, options, ...field }: Omit<FieldProps, 'children'> & {
  value: string;
  onChange: (value: string) => void;
  options: readonly (string | { value: string; label: string })[];
}) {
  return (
    <Field {...field}>
      {(props) => (
        <select {...props} value={value} onChange={(e) => onChange(e.target.value)} className={inputCls}>
          {options.map((o) => {
            const option = typeof o === 'string' ? { value: o, label: o } : o;
            return <option key={option.value} value={option.value}>{option.label}</option>;
          })}
        </select>
      )}
    </Field>
  );
}

export function EditorCard({ id, title, description, action, children }: {
  id?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className={`flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6 ${children ? '' : 'pb-5'}`}>
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold text-slate-900">{title}</h2>
          {description && <p className="mt-0.5 text-[13px] leading-relaxed text-slate-500">{description}</p>}
        </div>
        {action}
      </div>
      {children && <div className="space-y-5 px-5 pb-6 pt-5 sm:px-6">{children}</div>}
    </section>
  );
}

export function Toggle({ checked, onChange, label, description }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
        <span className="h-6 w-10 rounded-full bg-slate-300 transition-colors peer-checked:bg-brand-600 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/25" />
        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold text-slate-800">{label}</span>
        {description && <span className="block text-xs text-slate-500">{description}</span>}
      </span>
    </label>
  );
}

export function EmptyPane({ icon: Icon, title, text, children }: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-10 text-center">
      <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
        <Icon className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-[13px] leading-relaxed text-slate-500">{text}</p>
      {children && <div className="mt-4 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export function MoveButtons({ name, isFirst, isLast, onMove, onRemove }: {
  name: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (direction: 'up' | 'down') => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center">
      <button type="button" className={btn.icon} disabled={isFirst} onClick={() => onMove('up')} aria-label={`Move ${name} up`}><ArrowUp className="h-4 w-4" /></button>
      <button type="button" className={btn.icon} disabled={isLast} onClick={() => onMove('down')} aria-label={`Move ${name} down`}><ArrowDown className="h-4 w-4" /></button>
      <button type="button" className={btn.iconDanger} onClick={onRemove} aria-label={`Remove ${name}`}><Trash2 className="h-4 w-4" /></button>
    </div>
  );
}

const chipCls = 'inline-flex h-8 items-center gap-1 rounded-full border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-600 transition-colors hover:border-brand-400 hover:bg-brand-50 hover:text-brand-700';

/**
 * Edits "Label: value" text as rows. Text that is not in that shape stays an ordinary text box.
 * Rows are kept here while they are half typed, because only complete rows are written to the text.
 */
export function PairRowsField({ id, label, kind, value, onChange, presets, labelPlaceholder, valuePlaceholder, required, error, hint }: {
  id: string;
  label: string;
  kind: PairKind;
  value: string;
  onChange: (value: string) => void;
  presets: string[];
  labelPlaceholder: string;
  valuePlaceholder: string;
  required?: boolean;
  error?: string;
  hint?: string;
}) {
  const written = useRef(value);
  const [rows, setRows] = useState<PairRow[]>(() => parsePairs(value, kind) ?? []);
  const [isText, setIsText] = useState(() => parsePairs(value, kind) === null);

  // The text changed from outside: another form was opened or a JSON file was imported.
  useEffect(() => {
    if (value === written.current) return;
    written.current = value;
    const parsed = parsePairs(value, kind);
    setIsText(parsed === null);
    setRows(parsed ?? []);
  }, [value, kind]);

  const write = (text: string) => {
    written.current = text;
    onChange(text);
  };
  const update = (next: PairRow[]) => {
    setRows(next);
    write(joinPairs(next, kind));
  };
  const unused = presets.filter((p) => !rows.some((r) => r.label.trim().toLowerCase() === p.toLowerCase()));

  if (isText) {
    return (
      <Field id={id} label={label} required={required} error={error} hint="Written as free text, so the page shows it as a paragraph.">
        {(props) => (
          <>
            <textarea {...props} rows={3} value={value} onChange={(e) => write(e.target.value)} className={textareaCls} />
            <button type="button" className="mt-2 text-xs font-semibold text-brand-700 hover:underline" onClick={() => { setIsText(false); setRows([]); write(''); }}>
              Clear and use rows
            </button>
          </>
        )}
      </Field>
    );
  }

  return (
    <fieldset id={id} tabIndex={-1} className="min-w-0 focus:outline-none">
      <legend className="mb-1.5 text-[13px] font-semibold text-slate-700">
        {label}
        {required && <span className="text-rose-600" aria-hidden="true"> *</span>}
      </legend>
      {rows.length > 0 && (
        <div className="mb-3 divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-300 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/15">
          {rows.map((row, i) => (
            <div key={i} className="flex items-center bg-white">
              <input
                type="text"
                aria-label={`${label}, row ${i + 1}, category`}
                value={row.label}
                placeholder={labelPlaceholder}
                onChange={(e) => update(rows.map((r, j) => (j === i ? { ...r, label: e.target.value } : r)))}
                className="h-11 min-w-0 flex-1 bg-transparent px-3.5 text-sm font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
              />
              <input
                type="text"
                aria-label={`${label}, row ${i + 1}, value`}
                value={row.value}
                placeholder={valuePlaceholder}
                autoFocus={row.value === '' && row.label !== '' && i === rows.length - 1}
                onChange={(e) => update(rows.map((r, j) => (j === i ? { ...r, value: e.target.value } : r)))}
                className="h-11 w-28 shrink-0 border-l border-slate-200 bg-transparent px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:w-40"
              />
              <button type="button" aria-label={`Remove row ${i + 1}`} onClick={() => update(rows.filter((_, j) => j !== i))} className="mr-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {unused.map((preset) => (
          <button key={preset} type="button" className={chipCls} onClick={() => update([...rows, { label: preset, value: '' }])}>
            <Plus className="h-3 w-3" /> {preset}
          </button>
        ))}
        <button type="button" className={chipCls} onClick={() => update([...rows, { label: '', value: '' }])}>
          <Plus className="h-3 w-3" /> Other
        </button>
      </div>
      {(error || hint) && <p className={`mt-2 text-xs ${error ? 'font-medium text-rose-700' : 'text-slate-500'}`}>{error || hint}</p>}
    </fieldset>
  );
}

/** Edits the selection process as an ordered list of steps. */
export function StepsField({ id, label, value, onChange, presets, hint }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  presets: string[];
  hint?: string;
}) {
  const written = useRef(value);
  const [steps, setSteps] = useState<string[]>(() => listSteps(value));

  useEffect(() => {
    if (value === written.current) return;
    written.current = value;
    setSteps(listSteps(value));
  }, [value]);

  const update = (next: string[]) => {
    setSteps(next);
    written.current = joinSteps(next);
    onChange(written.current);
  };
  const unused = presets.filter((p) => !steps.some((s) => s.trim().toLowerCase() === p.toLowerCase()));

  return (
    <fieldset id={id} tabIndex={-1} className="min-w-0 focus:outline-none">
      <legend className="mb-1.5 text-[13px] font-semibold text-slate-700">{label}</legend>
      {steps.length > 0 && (
        <ol className="mb-3 space-y-2">
          {steps.map((step, i) => (
            <li key={i} className="flex items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-xs font-bold text-white">{i + 1}</span>
              <input
                type="text"
                aria-label={`Step ${i + 1}`}
                value={step}
                placeholder="Name of this step"
                autoFocus={step === '' && i === steps.length - 1}
                onChange={(e) => update(steps.map((s, j) => (j === i ? e.target.value : s)))}
                className={`${inputCls} !h-10`}
              />
              <MoveButtons
                name={`step ${i + 1}`}
                isFirst={i === 0}
                isLast={i === steps.length - 1}
                onMove={(dir) => {
                  const next = [...steps];
                  const to = dir === 'up' ? i - 1 : i + 1;
                  [next[i], next[to]] = [next[to], next[i]];
                  update(next);
                }}
                onRemove={() => update(steps.filter((_, j) => j !== i))}
              />
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap gap-2">
        {unused.map((preset) => (
          <button key={preset} type="button" className={chipCls} onClick={() => update([...steps, preset])}>
            <Plus className="h-3 w-3" /> {preset}
          </button>
        ))}
        <button type="button" className={chipCls} onClick={() => update([...steps, ''])}>
          <Plus className="h-3 w-3" /> Other step
        </button>
      </div>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </fieldset>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warning' | 'error'; children: React.ReactNode }) {
  const cls = {
    info: 'border-slate-200 bg-slate-50 text-slate-600',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    error: 'border-rose-200 bg-rose-50 text-rose-900',
  }[tone];
  return (
    <div className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed ${cls}`}>
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 opacity-70" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
