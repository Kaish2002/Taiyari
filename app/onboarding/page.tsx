'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Loader2 } from 'lucide-react';
import { AdmitCard, Barcode, CardScreenLogo } from '@/components/auth/AdmitCard';
import { useAuth } from '@/lib/context/AuthContext';
import { launchedHubFor } from '@/lib/exams/launchedExams';
import { EXAM_CHOICES, LANGUAGE_CHOICES, STAGE_CHOICES } from '@/lib/onboarding/questions';
import { markQuestionsSkipped } from '@/lib/onboarding/skipped';
import { isSafeInternalRedirect } from '@/lib/security/redirectValidation';
import { supabase } from '@/lib/supabase/client';
import { isUuid } from '@/lib/utils/personalization';

const OTHER_EXAM = 'other';
const LAST_STEP = 2;

/** Where the student was heading before the questions, or their home page. */
function nextPage(isAdmin: boolean): string {
  const params = new URLSearchParams(window.location.search);
  const target = params.get('redirect') || params.get('next');
  if (target && isSafeInternalRedirect(target) && !target.startsWith('/onboarding')) return target;
  return isAdmin ? '/admin' : '/dashboard';
}

interface OptionProps {
  group: string;
  label: string;
  hint: string;
  isSelected: boolean;
  onSelect: () => void;
  /** One line, for questions with more rows than fit a small phone. */
  isRow?: boolean;
}

function Option({ group, label, hint, isSelected, onSelect, isRow = false }: OptionProps) {
  return (
    <label className={`relative flex cursor-pointer rounded-[14px] border-2 px-3.5 transition-colors has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-brand-500/30 ${isSelected ? 'border-brand-600 bg-brand-50' : 'border-slate-300 bg-white active:bg-slate-50'} ${isRow ? 'h-12 items-center gap-2.5' : 'h-[76px] flex-col justify-center gap-0.5'}`}>
      <input type="radio" name={group} checked={isSelected} onChange={onSelect} className="sr-only" />
      <span className="font-display text-lg font-extrabold leading-[22px]">{label}</span>
      <span className="text-[13px] leading-[17px] text-slate-600">{hint}</span>
      {isSelected && (
        <span aria-hidden className={`absolute right-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand-600 text-white ${isRow ? 'top-3' : 'top-2'}`}>
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      )}
    </label>
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, user, loading, isAdmin, completeOnboarding } = useAuth();

  const [step, setStep] = useState(0);
  const [exam, setExam] = useState('');
  const [typedExam, setTypedExam] = useState('');
  const [stage, setStage] = useState('');
  const [language, setLanguage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState('');

  // Set before saving: the saved profile counts as onboarded, which must not send the
  // student away before they have seen the finished card.
  const hasSubmitted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (loading || hasSubmitted.current) return;
    if (!user) {
      window.location.replace('/auth/login?signed_out=1');
    } else if (profile?.onboarding_completed) {
      router.replace(nextPage(isAdmin));
    }
  }, [loading, user, profile?.onboarding_completed, isAdmin, router]);

  // An exam chosen before (in the old form, or in Profile) is already selected
  const earlierExam = profile?.target_exams?.[0];
  useEffect(() => {
    if (!earlierExam) return;
    let isCurrent = true;
    const select = (slug: string | undefined) => {
      const hub = slug && launchedHubFor({ slug });
      if (isCurrent && hub) setExam((current) => current || hub.examSlugs[0]);
    };
    if (isUuid(earlierExam)) {
      supabase.from('exams').select('slug').eq('id', earlierExam).maybeSingle().then(({ data }) => select(data?.slug));
    } else {
      select(earlierExam.trim().toLowerCase().replace(/\s+/g, '-'));
    }
    return () => { isCurrent = false; };
  }, [earlierExam]);

  // Screen readers and keyboards continue from the new question
  useEffect(() => {
    if (isFirstRender.current) isFirstRender.current = false;
    else {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }, [step, isDone]);

  const name: string = profile?.name || user?.user_metadata?.name || '';
  const photoUrl: string | null = profile?.avatar_url || user?.user_metadata?.avatar_url || null;
  const examLabel = exam === OTHER_EXAM ? typedExam.trim() : EXAM_CHOICES.find((c) => c.value === exam)?.label;
  const stageLabel = STAGE_CHOICES.find((c) => c.value === stage)?.label;
  const languageLabel = LANGUAGE_CHOICES.find((c) => c.value === language)?.label;

  const answered = [Boolean(examLabel), Boolean(stage), Boolean(language)];
  const left = answered.filter((isAnswered) => !isAnswered).length;

  const handleNext = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!answered[step] || isSaving) return;
    if (step < LAST_STEP) {
      setStep(step + 1);
      return;
    }

    setIsSaving(true);
    setError('');
    hasSubmitted.current = true;
    const { error: saveError } = await completeOnboarding({
      target_exams: [exam === OTHER_EXAM ? typedExam.trim() : exam],
      preparation_level: stage as (typeof STAGE_CHOICES)[number]['value'],
      preferred_language: language as (typeof LANGUAGE_CHOICES)[number]['value'],
    });
    setIsSaving(false);
    if (saveError) {
      hasSubmitted.current = false;
      setError(saveError);
    } else {
      setIsDone(true);
    }
  };

  const handleSkip = () => {
    markQuestionsSkipped(true);
    router.replace(nextPage(isAdmin));
  };

  const questions = ['Which exam is this card for?', 'How far along are you?', 'Questions in which language?'];

  const stub = isDone ? (
    <>
      <span>Questions in<br /><strong className="font-bold text-slate-900">{languageLabel}</strong></span>
      <Barcode />
    </>
  ) : (
    <>
      <span>{left === 0 ? 'All answered.' : `${left} more ${left === 1 ? 'answer' : 'answers'} and`}<br />{left === 0 ? 'Tap Finish.' : 'your card is ready'}</span>
      <span aria-hidden className="flex gap-1.5">
        {answered.map((isAnswered, i) => (
          <span key={i} className={`h-2 w-[26px] rounded-full transition-colors ${isAnswered ? 'bg-brand-600' : 'bg-slate-300'}`} />
        ))}
      </span>
    </>
  );

  return (
    <div className="-mb-16 flex min-h-dvh flex-col bg-brand-950 lg:mb-0">
      <div className="mx-auto flex h-[60px] w-full max-w-[960px] shrink-0 items-center justify-between pl-5 pr-2">
        <Link href="/" aria-label="TaiyariBook home"><CardScreenLogo /></Link>
        {!isDone && (
          <button type="button" onClick={handleSkip} className="h-11 rounded-xl px-3 text-sm font-semibold text-brand-200 active:text-white">
            Skip for now
          </button>
        )}
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col md:max-w-[960px] md:flex-row md:items-center md:gap-14 md:px-5 md:pb-16">
        <div className="shrink-0 px-5 pb-5 pt-1.5 md:w-[380px] md:p-0">
          <AdmitCard
            name={name}
            photoUrl={photoUrl}
            exam={examLabel}
            stage={stageLabel}
            active={isDone ? undefined : step === 0 ? 'exam' : step === 1 ? 'stage' : undefined}
            stub={stub}
            isStamped={isDone}
          />
        </div>

        <section className="flex flex-1 flex-col rounded-t-[26px] bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-5 text-slate-900 md:min-h-[430px] md:flex-1 md:rounded-[26px] md:p-8">
          {isDone ? (
            <div className="flex flex-1 flex-col">
              <h1 ref={heading} tabIndex={-1} className="font-display text-[23px] font-extrabold leading-[30px] tracking-tight outline-none">
                Your card is ready{name ? `, ${name.split(' ')[0]}` : ''}
              </h1>
              <p className="mt-2 text-[15px] leading-6 text-slate-600">
                Your daily study plan is now set for {examLabel}. You can change these answers any time in Profile.
              </p>
              <div className="min-h-6 flex-1" />
              <button type="button" onClick={() => router.replace(nextPage(isAdmin))} className="flex h-[54px] w-full items-center justify-center gap-2.5 rounded-[14px] bg-brand-600 text-base font-bold text-white active:bg-brand-700">
                Start preparing <ArrowRight aria-hidden className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleNext} className="flex flex-1 flex-col">
              <p className="text-sm font-semibold leading-5 text-brand-700">Question {step + 1} of 3</p>
              <h1 ref={heading} id="question" tabIndex={-1} className="mt-1 font-display text-[23px] font-extrabold leading-[30px] tracking-tight outline-none">
                {questions[step]}
              </h1>

              <div role="radiogroup" aria-labelledby="question" className={`mt-[18px] grid gap-2.5 ${step === 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {step === 0 && (
                  <>
                    {EXAM_CHOICES.map((c) => (
                      <Option key={c.value} group="exam" label={c.label} hint={c.hint} isSelected={exam === c.value} onSelect={() => setExam(c.value)} />
                    ))}
                    <Option group="exam" label="Other exam" hint="Type its name" isSelected={exam === OTHER_EXAM} onSelect={() => setExam(OTHER_EXAM)} />
                  </>
                )}
                {step === 1 && STAGE_CHOICES.map((c) => (
                  <Option key={c.value} group="stage" label={c.label} hint={c.hint} isSelected={stage === c.value} onSelect={() => setStage(c.value)} isRow />
                ))}
                {step === 2 && LANGUAGE_CHOICES.map((c) => (
                  <Option key={c.value} group="language" label={c.label} hint={c.hint} isSelected={language === c.value} onSelect={() => setLanguage(c.value)} />
                ))}
              </div>

              {step === 0 && exam === OTHER_EXAM && (
                <div className="mt-3">
                  <label htmlFor="typed-exam" className="text-[13px] font-semibold text-slate-700">Name of your exam</label>
                  <input
                    id="typed-exam"
                    autoFocus
                    maxLength={60}
                    autoComplete="off"
                    value={typedExam}
                    onChange={(e) => setTypedExam(e.target.value)}
                    placeholder="For example, IBPS PO"
                    className="mt-1 h-12 w-full rounded-xl border-2 border-slate-300 px-3.5 text-base font-semibold outline-none placeholder:font-normal placeholder:text-slate-500 focus:border-brand-600"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-sm font-semibold text-rose-800">
                  <AlertCircle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> {error}
                </p>
              )}

              <div className="min-h-5 flex-1" />
              <div className="flex gap-2.5">
                {step > 0 && (
                  <button type="button" onClick={() => setStep(step - 1)} disabled={isSaving} aria-label="Previous question" className="flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-[14px] border-2 border-slate-300 text-slate-700 active:bg-slate-50">
                    <ArrowLeft aria-hidden className="h-5 w-5" />
                  </button>
                )}
                <button type="submit" disabled={!answered[step] || isSaving} className="flex h-[54px] flex-1 items-center justify-center gap-2.5 rounded-[14px] bg-brand-600 text-base font-bold text-white active:bg-brand-700 disabled:bg-slate-200 disabled:text-slate-600">
                  {isSaving ? (
                    <><Loader2 aria-hidden className="h-5 w-5 animate-spin" /> Saving…</>
                  ) : (
                    <>{step < LAST_STEP ? 'Next' : 'Finish'} <ArrowRight aria-hidden className="h-5 w-5" /></>
                  )}
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
