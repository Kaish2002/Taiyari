'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Loader2, X } from 'lucide-react';
import { AdmitCard, Barcode } from '@/components/auth/AdmitCard';
import { useAuth } from '@/lib/context/AuthContext';
import { EXAM_CHOICES, LANGUAGE_CHOICES, STAGE_CHOICES } from '@/lib/onboarding/questions';
import { describeTargets, targetLabel, toggleChoice } from '@/lib/onboarding/targets';
import type { UserGender, UserProfile } from '@/lib/types';
import { calculateAge } from '@/lib/utils/personalization';
import { getIndianTodayDateString } from '@/lib/utils/deadlineHelper';
import { useExamRows } from './useExamRows';

const GENDERS: { value: UserGender; label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

const legendCls = 'text-sm font-bold text-slate-900';
const choiceCls = 'relative flex cursor-pointer rounded-xl border-2 border-slate-300 bg-white transition-colors has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-500/30';
const inputCls = 'mt-1.5 h-12 w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-500 focus:border-brand-600';

function Tick() {
  return (
    <span aria-hidden className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white">
      <Check className="h-3.5 w-3.5" strokeWidth={3} />
    </span>
  );
}

/** One answer out of a few short ones, side by side. */
function Segments<T extends string>({ legend, note, name, choices, value, onChange, columns }: {
  legend: string;
  note?: string;
  name: string;
  choices: readonly { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  columns: string;
}) {
  return (
    <fieldset>
      <legend className={legendCls}>{legend}{note && <span className="font-normal text-slate-600"> {note}</span>}</legend>
      <div className={`mt-1.5 grid gap-1.5 ${columns}`}>
        {choices.map((choice) => (
          <label key={choice.value} className={`${choiceCls} h-11 items-center justify-center px-1 text-center text-[13px] font-bold text-slate-700 has-[:checked]:text-brand-800 sm:text-sm`}>
            <input type="radio" name={name} checked={value === choice.value} onChange={() => onChange(choice.value)} className="sr-only" />
            {choice.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface Draft {
  name: string;
  exams: string[];
  stage: UserProfile['preparation_level'];
  language: UserProfile['preferred_language'];
  dob: string;
  gender: UserGender | null;
}

function ProfileDialog({ onClose }: { onClose: () => void }) {
  const { profile, user, saveProfile } = useAuth();
  const dialog = useRef<HTMLDialogElement>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const [saved] = useState<Draft>(() => ({
    name: profile?.name || user?.user_metadata?.full_name || user?.user_metadata?.name || '',
    exams: profile?.target_exams ?? [],
    stage: profile?.preparation_level || 'beginner',
    language: profile?.preferred_language || 'en',
    dob: profile?.date_of_birth || '',
    gender: (profile?.gender as UserGender) || null,
  }));
  const [draft, setDraft] = useState(saved);
  const patch = (changes: Partial<Draft>) => { setDraft((current) => ({ ...current, ...changes })); setError(''); };
  const [typedExam, setTypedExam] = useState<string | null>(null);
  const [active, setActive] = useState<'name' | 'exam' | 'stage' | undefined>();
  const [status, setStatus] = useState<'editing' | 'saving' | 'saved'>('editing');
  const [error, setError] = useState('');

  const examRows = useExamRows(saved.exams);
  const targets = describeTargets(draft.exams, examRows ?? []);
  const otherExams = targets.filter((target) => !target.choice);
  const age = calculateAge(draft.dob);
  const hasChanges = JSON.stringify(draft) !== JSON.stringify(saved);

  const card = {
    name: draft.name,
    photoUrl: profile?.avatar_url || user?.user_metadata?.avatar_url,
    exam: targetLabel(targets),
    stage: STAGE_CHOICES.find((choice) => choice.value === draft.stage)?.label,
    active,
    isStamped: status === 'saved',
    stampText: 'Saved',
  };

  // A native dialog keeps the focus inside and closes on Escape
  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
    document.documentElement.style.overflow = 'hidden';
    return () => { document.documentElement.style.overflow = ''; };
  }, []);

  useEffect(() => {
    if (status !== 'saved') return;
    const timer = setTimeout(onClose, 1300);
    return () => clearTimeout(timer);
  }, [status, onClose]);

  const addTypedExam = () => {
    const name = typedExam?.trim();
    if (name && !draft.exams.some((exam) => exam.toLowerCase() === name.toLowerCase())) patch({ exams: [...draft.exams, name] });
    setTypedExam(null);
  };

  const handleSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (draft.dob && draft.dob > getIndianTodayDateString()) {
      setError('The date of birth is in the future.');
      return;
    }
    setStatus('saving');
    setError('');
    // An exam that was typed but not added yet counts too
    const typed = typedExam?.trim();
    const exams = typed ? [...draft.exams, typed] : draft.exams;
    const { error: saveError } = await saveProfile({
      name: draft.name.trim(),
      target_exams: exams,
      preparation_level: draft.stage,
      preferred_language: draft.language,
      date_of_birth: draft.dob || null,
      gender: draft.gender,
      ...(exams.length > 0 && { onboarding_completed: true }),
    });
    if (saveError) {
      setStatus('editing');
      setError('Your card was not saved. Check your internet and try again.');
      return;
    }
    setStatus('saved');
    scroller.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Your admit card"
      onClose={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-brand-950 p-0 text-left text-slate-900 backdrop:bg-slate-950/70 md:m-auto md:h-[min(660px,92dvh)] md:w-[min(880px,94vw)] md:rounded-[26px]"
    >
      <form onSubmit={handleSave} className="flex h-full flex-col md:grid md:grid-cols-[350px_minmax(0,1fr)] md:grid-rows-[minmax(0,1fr)_auto]">
        <h2 className="flex h-14 shrink-0 items-center px-4 font-display text-lg font-extrabold text-white md:hidden">Your admit card</h2>
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain md:contents">
          <div className="px-4 pb-4 md:row-span-2 md:px-6 md:py-7">
            <h2 className="hidden pb-5 font-display text-2xl font-extrabold text-white md:block">Your admit card</h2>
            <div className="md:hidden"><AdmitCard {...card} exam={targetLabel(targets, true)} isCompact /></div>
            <div className="hidden md:block">
              <AdmitCard {...card} stub={<><span>Questions in<br /><strong className="font-bold text-slate-900">{LANGUAGE_CHOICES.find((choice) => choice.value === draft.language)?.label}</strong></span><Barcode /></>} />
            </div>
            <p className="mt-4 hidden text-sm leading-5 text-brand-200 md:block">Your daily plan follows the exam on this card.</p>
          </div>

          <div onBlur={() => setActive(undefined)} className="space-y-5 rounded-t-[26px] bg-white px-4 pb-6 pt-5 md:overflow-y-auto md:rounded-none md:px-7 md:pt-7">
            <fieldset onFocus={() => setActive('exam')}>
              <legend className={legendCls}>Exams you are preparing for</legend>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {EXAM_CHOICES.map((choice) => {
                  const isChosen = targets.some((target) => target.choice === choice.value);
                  return (
                    <label key={choice.value} className={`${choiceCls} h-[60px] flex-col justify-center px-3 ${examRows ? '' : 'animate-pulse'}`}>
                      <input type="checkbox" disabled={!examRows} checked={isChosen} onChange={() => patch({ exams: toggleChoice(draft.exams, choice.value, examRows ?? []) })} className="sr-only" />
                      <span className="font-display text-base font-extrabold leading-5">{choice.label}</span>
                      <span className="text-xs leading-4 text-slate-600">{choice.hint}</span>
                      {isChosen && <Tick />}
                    </label>
                  );
                })}
                {otherExams.map((exam) => (
                  <label key={exam.stored} className={`${choiceCls} h-[60px] flex-col justify-center px-3`}>
                    <input type="checkbox" checked onChange={() => patch({ exams: draft.exams.filter((stored) => stored !== exam.stored) })} className="sr-only" />
                    <span className="truncate pr-5 font-display text-base font-extrabold leading-5">{exam.label}</span>
                    <span className="text-xs leading-4 text-slate-600">Your own exam</span>
                    <Tick />
                  </label>
                ))}
                {typedExam === null && (
                  <button type="button" onClick={() => setTypedExam('')} className="flex h-[60px] flex-col justify-center rounded-xl border-2 border-dashed border-slate-300 px-3 text-left hover:border-slate-400">
                    <span className="font-display text-base font-extrabold leading-5">Other exam</span>
                    <span className="text-xs leading-4 text-slate-600">Type its name</span>
                  </button>
                )}
              </div>
              {typedExam !== null && (
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    autoFocus
                    aria-label="Name of your exam"
                    maxLength={60}
                    autoComplete="off"
                    value={typedExam}
                    onChange={(e) => setTypedExam(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addTypedExam(); } }}
                    placeholder="For example, IBPS PO"
                    className={`${inputCls} !mt-0 min-w-0 flex-1`}
                  />
                  <button type="button" onClick={addTypedExam} className="h-12 shrink-0 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700">{typedExam.trim() ? 'Add' : 'Cancel'}</button>
                </div>
              )}
              {targets.length > 1 && <p className="mt-2 text-[13px] leading-[18px] text-slate-600">Your daily plan follows {targets[0].label}, the first exam on your card.</p>}
            </fieldset>

            <div onFocus={() => setActive('stage')}>
              <Segments legend="How far along are you?" name="stage" choices={STAGE_CHOICES} value={draft.stage} onChange={(stage) => patch({ stage })} columns="grid-cols-3" />
            </div>
            <Segments legend="Questions in" name="language" choices={LANGUAGE_CHOICES} value={draft.language} onChange={(language) => patch({ language })} columns="grid-cols-2" />

            <label className="block" onFocus={() => setActive('name')}>
              <span className={legendCls}>Name on the card</span>
              <input type="text" required maxLength={80} autoComplete="name" value={draft.name} onChange={(e) => patch({ name: e.target.value })} className={inputCls} />
            </label>

            <label className="block">
              <span className="flex items-baseline justify-between">
                <span className={legendCls}>Date of birth <span className="font-normal text-slate-600">(optional)</span></span>
                {age !== null && <span className="text-[13px] font-bold text-emerald-700">Age {age}</span>}
              </span>
              <input type="date" min="1930-01-01" max={getIndianTodayDateString()} value={draft.dob} onChange={(e) => patch({ dob: e.target.value })} className={inputCls} />
            </label>
            <Segments legend="Gender" note="(optional)" name="gender" choices={GENDERS} value={draft.gender} onChange={(gender) => patch({ gender })} columns="grid-cols-2 sm:grid-cols-4 md:grid-cols-2" />

            <p className="break-words text-[13px] leading-[18px] text-slate-600">You sign in with {profile?.email || user?.email}.</p>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 md:px-7 md:pb-5">
          {error && (
            <p role="alert" className="mb-2.5 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">
              <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> {error}
            </p>
          )}
          <button
            type="submit"
            disabled={status !== 'editing' || !(hasChanges || typedExam?.trim())}
            className={`flex h-[52px] w-full items-center justify-center gap-2 rounded-[14px] text-base font-bold ${status === 'saved' ? 'bg-emerald-700 text-white' : 'bg-brand-600 text-white hover:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-600'}`}
          >
            {status === 'saving' ? <><Loader2 aria-hidden className="h-5 w-5 animate-spin" /> Saving…</> : status === 'saved' ? <><Check aria-hidden className="h-5 w-5" /> Saved</> : 'Save card'}
          </button>
        </div>
      </form>

      {/* Last in the dialog, so that the first field and not this button gets the focus */}
      <button type="button" onClick={onClose} aria-label="Close" className="absolute right-1.5 top-1.5 z-20 flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/10 md:right-3 md:top-3 md:text-slate-500 md:hover:bg-slate-100 md:hover:text-slate-900">
        <X className="h-5 w-5" />
      </button>
    </dialog>
  );
}

interface ProfileSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/** The student's admit card to edit. It is built when it opens, so it always starts from the saved profile. */
export function ProfileSettingsModal({ isOpen, onClose }: ProfileSettingsModalProps) {
  const { profile } = useAuth();
  return isOpen ? <ProfileDialog key={profile?.id} onClose={onClose} /> : null;
}

export default ProfileSettingsModal;
