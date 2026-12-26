'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useMinutesLeft } from '@/components/dashboard/useMinutesLeft';
import { MemberCurrentAffairs } from '@/components/home/member/MemberCurrentAffairs';
import { DEFAULT_SOCIAL_CHANNELS } from '@/lib/config/socialChannels';
import { useAuth } from '@/lib/context/AuthContext';
import { LAUNCHED_HUBS } from '@/lib/exams/launchedExams';
import { NEXT_EXAMS } from '@/lib/exams/nextExams';
import { percentOf, studyTime } from '@/lib/dashboard/results';
import { stopTitle } from '@/lib/metro/labels';
import { nextStop, percentText, progressOf, stopNumbers, stopProgress, type Line, type Stop } from '@/lib/metro/metroMap';
import type { MetroResponse } from '@/lib/metro/response';
import { EXAM_CHOICES } from '@/lib/onboarding/questions';
import { describeTargets } from '@/lib/onboarding/targets';
import type { UserProfile } from '@/lib/types';
import { topicHref } from '@/lib/utils/dailyStudyPlan';
import { isUuid } from '@/lib/utils/personalization';
import { DepartureBoard } from './DepartureBoard';
import { ExamSwitch } from './ExamSwitch';
import { daysLeftText } from './goal';
import { HeadingBars, MapBars, MetroSkeleton, Night, PAGE, WIDE } from './MetroSkeleton';
import { OtherExams } from './OtherExams';
import { PastPapers } from './PastPapers';
import { RouteLine } from './RouteLine';
import { Shortcuts } from './Shortcuts';
import { SubjectProgress } from './SubjectProgress';
import { useHomeExtras } from './useHomeExtras';
import { useMetro } from './useMetro';

const MAIN_BUTTON = 'flex h-[52px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[14px] bg-saffron-400 px-4 font-bold text-slate-950 hover:bg-saffron-300 sm:px-6 lg:text-lg';
const LAST_CHOICE = 'taiyari_map_exam';

interface MapChoice { exam: string; /** The first exam on the student's card at that time. */ card: string | null }

function readChoice(): MapChoice | null {
  try {
    const stored: MapChoice | null = JSON.parse(window.localStorage.getItem(LAST_CHOICE) ?? 'null');
    return EXAM_CHOICES.some((choice) => choice.value === stored?.exam) ? stored : null;
  } catch {
    return null;
  }
}

/** The exam on the map: the one chosen there last, or the first one on the student's card. */
function useMapExam(own: string[]): [string | null, (exam: string) => void] {
  const [chosen, setChosen] = useState(readChoice);
  const card = own[0] ?? null;
  const choose = (exam: string) => {
    const next = { exam, card };
    setChosen(next);
    try { window.localStorage.setItem(LAST_CHOICE, JSON.stringify(next)); } catch { /* A private window forgets it */ }
  };
  // A new first exam on the card counts more than an older choice
  return [chosen && chosen.card === card ? chosen.exam : card, choose];
}

function RunningTest({ test }: { test: NonNullable<MetroResponse['running']> }) {
  const minutes = useMinutesLeft(test.deadline);
  if (minutes !== null && minutes <= 0) return null;
  return (
    <section aria-label="Test in progress" className="mb-5 flex items-center justify-between gap-4 rounded-[14px] bg-saffron-400 py-2.5 pl-4 pr-2.5 text-slate-950">
      <p className="min-w-0 text-sm leading-snug sm:text-base"><b className="font-display font-extrabold">Test still running{minutes !== null && `, ${minutes} min left`}</b><span className="block truncate text-[13px] sm:text-sm">{test.title}</span></p>
      <Link href={test.href} className="flex h-11 shrink-0 items-center rounded-xl bg-brand-950 px-4 text-sm font-bold text-white hover:bg-brand-900">Resume</Link>
    </section>
  );
}

/** The signed-in home page: the route to the student's exam as a metro map. */
export function MetroHome({ profile, notificationSlot }: { profile: UserProfile; notificationSlot?: ReactNode }) {
  const { setIsProfileModalOpen, saveProfile } = useAuth();
  const targets = profile.target_exams ?? [];
  const { exams, forms, articles } = useHomeExtras(targets.some(isUuid));
  const own = Array.from(new Set(describeTargets(targets, exams ?? []).flatMap((target) => target.choice ?? [])));
  const [exam, chooseExam] = useMapExam(own);
  const { data, hasFailed, reload, toggleTick } = useMetro(exam, profile.id);
  const [stageCode, setStageCode] = useState<string | null>(null);
  const [lineId, setLineId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const firstName = (profile.name || 'Student').trim().split(' ')[0];
  const editCard = () => setIsProfileModalOpen(true);
  const whatsapp = DEFAULT_SOCIAL_CHANNELS.whatsapp;
  if (!exams) return <MetroSkeleton />;

  const around = (
    <>
      {forms.length > 0 && <DepartureBoard forms={forms} rows={5} />}
      {articles.length > 0 && <div className="-mx-4 sm:-mx-6 lg:-mx-8"><MemberCurrentAffairs items={articles} /></div>}
      {whatsapp?.url && (
        <a href={whatsapp.url} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-4 rounded-[18px] bg-brand-950 px-4 py-4 text-white hover:bg-brand-900 lg:px-8 lg:py-5">
          <span className="font-display text-base font-extrabold leading-tight lg:text-xl">Last dates and results on WhatsApp</span>
          <span className="flex h-11 shrink-0 items-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-slate-900"><MessageCircle aria-hidden className="h-4 w-4 text-emerald-600" /> Join</span>
        </a>
      )}
    </>
  );

  if (!exam) {
    const choose = async (choice: string) => {
      setIsSaving(true);
      const { error } = await saveProfile({ target_exams: [...targets, choice] });
      setSaveError(error);
      setIsSaving(false);
    };
    return (
      <div className={PAGE}>
        <Night>
          <h1 className="font-display text-[38px] font-extrabold leading-[1.05] tracking-tight lg:text-[60px]">Where to, {firstName}?</h1>
          <p className="mt-2.5 text-[15px] text-brand-100 lg:mt-3 lg:text-lg">Choose your exam, and your map opens.</p>
          <ul className="mt-6 grid gap-3 md:grid-cols-3 lg:gap-5">
            {EXAM_CHOICES.map(({ value, label, hint }, i) => (
              <li key={value}>
                <button type="button" disabled={isSaving} onClick={() => choose(value)} className="group relative flex h-24 w-full items-center gap-4 overflow-hidden rounded-[18px] bg-white/10 px-5 text-left hover:bg-white/[0.16] disabled:opacity-60 lg:h-28">
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-2" style={{ background: ['#38bdf8', '#fbbf24', '#34d399'][i % 3] }} />
                  <span className="flex-1"><span className="block font-display text-2xl font-extrabold">{label}</span><span className="text-sm text-brand-200">{hint}</span></span>
                  <ArrowRight aria-hidden className="h-6 w-6 transition-transform group-hover:translate-x-1" />
                </button>
              </li>
            ))}
          </ul>
          {saveError && <p role="alert" className="mt-4 text-sm font-semibold text-rose-300">{saveError}</p>}
        </Night>
        {notificationSlot}
        <div className={`${WIDE} space-y-5 pt-6 lg:space-y-7 lg:pt-8`}>{around}</div>
      </div>
    );
  }

  const hub = LAUNCHED_HUBS.find((h) => h.examSlugs[0] === exam)!;
  const goalPlan = NEXT_EXAMS[hub.key];
  const names = Object.fromEntries(goalPlan.stops.map((stop) => [stop.code ?? '', stop.name]));
  const stages = data?.map.stages ?? [];
  const stage = stages.find((s) => s.code === stageCode) ?? stages.find((s) => !s.isWritten && nextStop(s)) ?? stages[0] ?? null;
  const here = stage && nextStop(stage);
  const goalAt = Math.max(0, goalPlan.stops.findIndex((stop) => stop.code && stop.code === stage?.code));
  const goal = goalPlan.stops[goalAt];
  const hrefOf = (stop: Stop) => topicHref({ id: stop.id, examId: exam });
  const stops = stage?.lines.flatMap((l) => l.stops) ?? [];
  const progress = progressOf(stops, stage?.isWritten);
  const isAllDone = progress.total > 0 && progress.done === progress.total;
  const hasQuestions = stops.some((stop) => stop.questions > 0);
  const line = stage && (stage.lines.find((l) => l.id === lineId) ?? here?.line ?? stage.lines[0]);

  const showLine = (l: Line) => {
    setLineId(l.id);
    document.getElementById('subjects')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  const [lead, name] = here ? ['Next stop', stopTitle(here.stop.name)] : isAllDone ? ['All done', goalPlan.name] : ['Your route to', goalPlan.name];
  const hereDone = here && stopProgress(here.stop);
  const text = !stage ? null
    : here && stage.isWritten ? 'Tick it when you have finished it.'
    : here ? (here.stop.answered > 0 ? stopNumbers(here.stop) : `0 of ${hereDone!.total.toLocaleString('en-IN')} questions solved`)
    : isAllDone ? (stage.isWritten ? 'You finished every chapter.' : 'You solved every question. Mixed sets keep them fresh.')
    : `${hub.name} questions are not open yet.`;

  const right = data && data.map.answered > 0 ? percentOf(data.map.right, data.map.answered) : null;
  const goalDays = goal.date ? daysLeftText(goal.date) : null;
  // "148 days to Prelims", "Prelims: Tomorrow", "Exam day: Expected early May"
  const countdown = goalDays?.endsWith(' left') ? { value: goalDays.replace(' left', ''), label: `to ${goal.name}` } : { value: goalDays ?? goal.note ?? '', label: goal.name };
  const facts = data && [
    { value: data.map.solved.toLocaleString('en-IN'), label: 'solved' },
    { value: `${right ?? 0}%`, label: 'right' },
    { value: studyTime(data.map.seconds), label: 'time spent' },
    { value: percentText(progress), label: 'complete' },
  ];
  const routeProps = { isWritten: Boolean(stage?.isWritten), nextId: here?.stop.id ?? null, hrefOf, onTick: toggleTick, onMore: showLine };

  return (
    <div className={PAGE}>
      <Night>
        {data?.running && <RunningTest test={data.running} />}
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:justify-start">
          <ExamSwitch examName={goalPlan.name} current={exam} own={own} onChoose={(choice) => { chooseExam(choice); setStageCode(null); setLineId(null); }} onEditCard={editCard} />
          {stages.length > 1 && (
            <div role="group" aria-label="Stage of the exam" className="flex h-11 rounded-full bg-white/10 p-1 text-[13px] font-bold lg:text-sm">
              {stages.map((s) => <button key={s.code} type="button" aria-pressed={s === stage} onClick={() => { setStageCode(s.code); setLineId(null); }} className={`rounded-full px-3.5 ${s === stage ? 'bg-white text-brand-950' : 'hover:bg-white/10'}`}>{names[s.code ?? '']}</button>)}
            </div>
          )}
        </div>

        {!data && !hasFailed && <><HeadingBars /><MapBars /></>}
        {(stage || hasFailed) && (
          <div className="mt-5 flex items-end justify-between gap-8">
            <div className="flex min-w-0 flex-1 items-center justify-between gap-3 lg:flex-none lg:justify-start lg:gap-8">
              <div className="min-w-0">
                <h1 className="text-balance font-display text-[27px] font-extrabold leading-[1.12] tracking-tight lg:text-[44px]"><span className="block text-sm font-bold leading-normal tracking-normal text-sky-300 lg:text-lg">{lead}</span> {name}</h1>
                {text && <p className="mt-1.5 text-sm tabular-nums text-brand-100 lg:text-base">{text}</p>}
              </div>
              {stage && (here && stage.isWritten ? <button type="button" onClick={() => toggleTick(here.stop)} className={MAIN_BUTTON}>Tick it off</button>
                : here ? <Link href={hrefOf(here.stop)} className={MAIN_BUTTON}>{here.stop.answered > 0 ? 'Continue' : 'Start'} <ArrowRight aria-hidden className="h-5 w-5" /></Link>
                : hasQuestions ? <Link href={`/pyqs/practice?exam=${exam}&mode=today`} className={MAIN_BUTTON}>Mixed set <ArrowRight aria-hidden className="h-5 w-5" /></Link>
                : <Link href="/live-forms" className={MAIN_BUTTON}>Open forms <ArrowRight aria-hidden className="h-5 w-5" /></Link>)}
            </div>
            {facts && (
              <dl className="hidden shrink-0 gap-8 lg:flex">
                {[...facts, countdown].map((fact) => (
                  <div key={fact.label} className="flex flex-col-reverse">
                    <dt className="mt-1 text-sm text-brand-200">{fact.label}</dt>
                    <dd className={`whitespace-nowrap font-display font-extrabold leading-none ${fact === countdown ? 'text-saffron-400' : ''} ${fact.value.length > 9 ? 'text-lg' : 'text-[26px]'}`}>{fact.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}

        {hasFailed && (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-white/10 p-5">
            <p className="text-sm sm:text-base">Your map could not be loaded. Check your internet and try again.</p>
            <button type="button" onClick={reload} className="h-11 rounded-xl bg-white px-5 text-sm font-bold text-brand-950 hover:bg-brand-50">Try again</button>
          </div>
        )}
        {stage && (
          <>
            <div className="mt-9 hidden space-y-6 lg:block">{stage.lines.map((l) => <RouteLine key={l.id} line={l} room={10} hasName {...routeProps} />)}</div>
            <div className="-mx-2 mt-5 lg:hidden"><RouteLine line={here?.line ?? stage.lines[0]} room={4} {...routeProps} /></div>
          </>
        )}
        {facts && (
          <p className="mt-5 flex flex-wrap justify-between gap-x-4 gap-y-1 border-t border-white/15 pt-4 text-sm text-brand-200 lg:hidden">
            <span><b className="text-white">{facts[0].value}</b> solved, <b className="text-white">{facts[1].value}</b> right</span>
            {goalDays?.endsWith(' left') ? <span><b className="text-saffron-400">{countdown.value}</b> {countdown.label}</span> : <span>{countdown.label}: <b className="text-saffron-400">{countdown.value}</b></span>}
          </p>
        )}
      </Night>

      <div className={`${WIDE} relative -mt-12 lg:-mt-14`}>
        <Shortcuts exam={exam} hasMocks={Boolean(data?.mocks.length)} saved={data?.saved ?? 0} right={right} openForms={forms.length} />
      </div>
      <div className={`${WIDE} space-y-5 pt-5 lg:space-y-7 lg:pt-7`}>
        {data && (
          <div className={`grid items-start gap-5 lg:gap-7 ${stage ? 'lg:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]' : ''}`}>
            {stage && line && <SubjectProgress stage={stage} nextId={routeProps.nextId} line={line} onChoose={(l) => setLineId(l.id)} hrefOf={hrefOf} onTick={toggleTick} />}
            <div className="space-y-5 lg:space-y-7">
              {data.papers.length > 0 && <PastPapers papers={data.papers} count={data.paperCount} allHref={`/exams/${exam}/pyq`} />}
              <OtherExams exams={data.otherExams} />
            </div>
          </div>
        )}
      </div>
      <div className="pt-11 lg:pt-14">{notificationSlot}</div>
      <div className={`${WIDE} space-y-5 pt-5 lg:space-y-7 lg:pt-7`}>{around}</div>
    </div>
  );
}
