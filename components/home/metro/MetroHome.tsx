'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronRight, MessageCircle } from 'lucide-react';
import { useMinutesLeft } from '@/components/dashboard/useMinutesLeft';
import { MemberCurrentAffairs } from '@/components/home/member/MemberCurrentAffairs';
import { DEFAULT_SOCIAL_CHANNELS } from '@/lib/config/socialChannels';
import { useAuth } from '@/lib/context/AuthContext';
import { LAUNCHED_HUBS } from '@/lib/exams/launchedExams';
import { NEXT_EXAMS } from '@/lib/exams/nextExams';
import { stopTitle } from '@/lib/metro/labels';
import { nextStop, stopGoal, stopsDone, type Stage, type Stop } from '@/lib/metro/metroMap';
import type { MetroResponse } from '@/lib/metro/response';
import { EXAM_CHOICES } from '@/lib/onboarding/questions';
import { describeTargets } from '@/lib/onboarding/targets';
import type { UserProfile } from '@/lib/types';
import { topicHref } from '@/lib/utils/dailyStudyPlan';
import { isUuid } from '@/lib/utils/personalization';
import { DepartureBoard } from './DepartureBoard';
import { ExamSwitch } from './ExamSwitch';
import { daysUntil } from './goal';
import { LineCards } from './LineCards';
import { HeadingBars, MapBars, MetroSkeleton, Night, PAGE, WIDE } from './MetroSkeleton';
import { RouteList } from './RouteList';
import { RouteMap } from './RouteMap';
import { TravelCard } from './TravelCard';
import { useHomeExtras } from './useHomeExtras';
import { useMetro } from './useMetro';

const MAIN_BUTTON = 'flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-saffron-400 px-7 font-bold text-slate-950 hover:bg-saffron-300 sm:flex-none lg:h-[54px] lg:text-lg';
const SIDE_BUTTON = 'flex h-12 items-center rounded-xl border-2 border-white/40 px-5 text-sm font-bold text-white hover:border-white lg:h-[54px] lg:px-6 lg:text-base';
const LAST_CHOICE = 'taiyari_map_exam';

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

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

/** Straight to a whole paper, or on to the other stage of the exam. */
function SideCard({ data, stage, names, onStage }: { data: MetroResponse; stage: Stage; names: Record<string, string>; onStage: (code: string | null) => void }) {
  const title = 'font-display text-xl font-extrabold tracking-tight lg:text-2xl';
  const tile = 'flex min-h-[50px] items-center gap-1.5 rounded-xl bg-brand-50 pl-3.5 pr-2.5 text-left hover:bg-brand-200';
  const { papers, mocks } = data;
  if (papers.length > 0 || mocks.length > 0) {
    const hasBoth = papers.length > 0 && mocks.length > 0;
    return (
      <section aria-labelledby="papers-title" className="flex flex-col rounded-[18px] bg-white p-4 lg:p-6">
        <h2 id="papers-title" className={title}>Express: {hasBoth ? 'full papers' : papers.length > 0 ? 'past papers' : 'mock tests'}</h2>
        <p className="mt-1 text-sm text-slate-600">Straight through a full paper, no stops.</p>
        {mocks.length > 0 && (
          <ul className="mt-4 space-y-2.5">
            {mocks.map((mock) => (
              <li key={mock.id}>
                <Link href={`/mock-tests/${mock.id}`} className={`${tile} py-2`}>
                  <span className="min-w-0 flex-1 font-bold leading-snug text-brand-950">{mock.title}<span className="block text-[13px] font-medium text-slate-600">Mock test, {mock.duration_minutes} min</span></span>
                  <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-brand-600" />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {hasBoth && <h3 className="-mb-2 mt-4 text-sm font-bold text-slate-600">Past papers</h3>}
        {papers.length > 0 && (
          <ul className="mt-4 grid flex-1 auto-rows-fr grid-cols-2 gap-2.5">
            {papers.map((paper) => (
              <li key={paper.slug} className="flex">
                <Link href={`/pyqs/${paper.slug}`} title={paper.title} className={`${tile} flex-1`}>
                  <span className="flex-1 whitespace-nowrap font-display text-lg font-extrabold text-brand-950">{paper.year} {/re-?exam/i.test(paper.title) && <small className="text-[11px] font-bold text-brand-700 lg:text-xs">re-exam</small>}</span>
                  <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-brand-600 max-[359px]:hidden" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    );
  }
  const stages = data.map.stages;
  const other = stages[stages.indexOf(stage) + 1] ?? stages[stages.indexOf(stage) - 1];
  if (!other) return null;
  const isLater = stages.indexOf(other) > stages.indexOf(stage);
  return (
    <section aria-labelledby="stage-title" className="flex flex-col rounded-[18px] bg-white p-4 lg:p-6">
      <h2 id="stage-title" className={title}>{isLater ? 'After' : 'Before'} {names[stage.code ?? '']}: the {names[other.code ?? '']} lines</h2>
      <ul className="mt-4 grid flex-1 auto-rows-fr grid-cols-2 gap-2.5">
        {other.lines.map((line) => (
          <li key={line.id} className="flex">
            <button type="button" onClick={() => onStage(other.code)} className={`${tile} flex-1 gap-3`}>
              <i aria-hidden className="h-5 w-5 shrink-0 rounded-full border-[4px] border-brand-950" style={{ background: line.color }} />
              <span className="min-w-0"><span className="block truncate font-display text-base font-extrabold leading-tight">{line.name}</span><span className="text-[13px] text-slate-600">{line.stops.length} stops</span></span>
            </button>
          </li>
        ))}
      </ul>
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
  const [openLineId, setOpenLineId] = useState<string | null>(null);
  const [isListOpen, setIsListOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const firstName = (profile.name || 'Student').trim().split(' ')[0];
  const editCard = () => setIsProfileModalOpen(true);
  const whatsapp = DEFAULT_SOCIAL_CHANNELS.whatsapp;
  if (!exams) return <MetroSkeleton />;

  /** @param rows how many forms are as high as the card beside them */
  const around = (sideCard: ReactNode, rows = 5) => (
    <>
      {forms.length > 0 && (
        <div className={`grid gap-5 lg:gap-7 ${sideCard ? 'lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]' : ''}`}>
          <DepartureBoard forms={forms} rows={rows} />
          {sideCard}
        </div>
      )}
      {forms.length === 0 && sideCard}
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
        <div className={`${WIDE} space-y-5 pt-6 lg:space-y-7 lg:pt-8`}>{around(null)}</div>
      </div>
    );
  }

  const hub = LAUNCHED_HUBS.find((h) => h.examSlugs[0] === exam)!;
  const goalPlan = NEXT_EXAMS[hub.key];
  const names = Object.fromEntries(goalPlan.stops.map((stop) => [stop.code ?? '', stop.name]));
  const stages = data?.map.stages ?? [];
  const stage = stages.find((s) => s.code === stageCode) ?? stages.find((s) => !s.isWritten && nextStop(s)) ?? stages[0] ?? null;
  const here = stage && nextStop(stage);
  const { done, total } = stage ? stopsDone(stage) : { done: 0, total: 0 };
  const goalAt = Math.max(0, goalPlan.stops.findIndex((stop) => stop.code && stop.code === stage?.code));
  const goal = goalPlan.stops[goalAt];
  const later = goalPlan.stops.slice(goalAt + 1);
  const days = goal.date ? daysUntil(goal.date) : null;
  const countdown = days !== null && days > 1 ? ` ${goal.name} is in ${days} days.` : '';
  const hrefOf = (stop: Stop) => topicHref({ id: stop.id, examId: exam });
  const isAllDone = total > 0 && done === total;
  const hasQuestions = Boolean(stage?.lines.some((line) => line.stops.some((stop) => stop.questions > 0)));

  /** Every chapter: in the cards under the drawn map, or in the list itself on smaller screens. */
  const showAllStops = () => {
    setIsListOpen(true);
    setOpenLineId(here?.line.id ?? stage?.lines[0].id ?? null);
    const isWide = window.matchMedia('(min-width: 1280px)').matches;
    requestAnimationFrame(() => document.getElementById(isWide ? 'stops' : 'route')?.scrollIntoView({ block: isWide ? 'center' : 'start', behavior: 'smooth' }));
  };

  const [lead, name] = here ? ['Next stop:', stopTitle(here.stop.name)] : isAllDone ? ['Every stop', 'is done'] : ['Your route to', goalPlan.name];
  const text = !stage ? null
    : here ? (stage.isWritten ? 'Tick a chapter when you have finished it.' : stopGoal(here.stop))
    : isAllDone ? `You finished all ${total} chapters for ${goalPlan.stops.length === 1 ? goalPlan.name : `${goalPlan.name} ${goal.name}`}. Mixed questions keep them fresh.`
    : hasQuestions ? 'Every open stop is done. The others open as soon as they have questions.'
    : `${hub.name} questions are not open yet. Each stop opens as soon as it has questions.`;

  const routeProps = { nextId: here?.stop.id ?? null, goal, later, examName: goalPlan.stops.length === 1 ? goalPlan.name : null, mocksHref: data?.mocks.length ? `/mock-tests?exam=${exam}` : null, hrefOf, onTick: toggleTick };

  const travelCard = <TravelCard name={profile.name || firstName} examName={hub.name} map={data?.map ?? null} isLoading={!hasFailed} done={done} total={total} />;

  return (
    <div className={PAGE}>
      <Night>
        {data?.running && <RunningTest test={data.running} />}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_396px] lg:items-start lg:gap-10">
          <div>
            <div className="flex items-center justify-between gap-3 text-[15px] font-semibold text-brand-200 sm:justify-start lg:text-lg">
              <p className="min-w-0 truncate">{greeting()}, {firstName}</p>
              <ExamSwitch examName={goalPlan.name} current={exam} own={own} onChoose={(choice) => { chooseExam(choice); setStageCode(null); setOpenLineId(null); setIsListOpen(false); }} onEditCard={editCard} />
            </div>
            {!data && !hasFailed ? <HeadingBars /> : <h1 className="mt-2 text-balance font-display text-[38px] font-extrabold leading-[1.05] tracking-tight lg:mt-3 lg:text-[60px]">{lead} <span className="inline-block text-sky-300">{name}</span></h1>}
            {text && <p className="mt-2.5 max-w-2xl text-pretty text-[15px] leading-relaxed text-brand-100 lg:mt-3 lg:text-lg">{text}{/* The drawn map has it at the exam */}<span className="xl:hidden">{countdown}</span></p>}
            {stage && (
              <div className="mt-4 flex flex-wrap gap-2.5 lg:mt-6">
                {here && stage.isWritten ? <button type="button" onClick={() => toggleTick(here.stop)} className={MAIN_BUTTON}>Tick it off</button>
                  : here ? <Link href={hrefOf(here.stop)} className={MAIN_BUTTON}>Start <ArrowRight aria-hidden className="h-5 w-5" /></Link>
                  : isAllDone || hasQuestions ? <Link href={`/pyqs/practice?exam=${exam}&mode=today`} className={MAIN_BUTTON}>Mixed practice <ArrowRight aria-hidden className="h-5 w-5" /></Link>
                  : data && data.papers.length > 0 ? <Link href={`/exams/${exam}/pyq`} className={MAIN_BUTTON}>Past papers <ArrowRight aria-hidden className="h-5 w-5" /></Link>
                  : <Link href="/live-forms" className={MAIN_BUTTON}>See open forms <ArrowRight aria-hidden className="h-5 w-5" /></Link>}
                <button type="button" onClick={showAllStops} className={SIDE_BUTTON}>{here ? 'Other stops' : 'All stops'}</button>
                {stages.length > 1 && (
                  <div role="group" aria-label="Stage of the exam" className="mt-1.5 grid basis-full grid-cols-2 rounded-full bg-white/10 p-1 text-[15px] font-bold sm:ml-2 sm:mt-0 sm:basis-auto lg:h-[54px]">
                    {stages.map((s) => <button key={s.code} type="button" aria-pressed={s === stage} onClick={() => { setStageCode(s.code); setOpenLineId(null); }} className={`h-10 rounded-full px-6 lg:h-full ${s === stage ? 'bg-white text-brand-950' : 'hover:bg-white/10'}`}>{names[s.code ?? '']}</button>)}
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="hidden lg:block">{travelCard}</div>
        </div>

        {hasFailed && (
          <div role="alert" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[18px] bg-white/10 p-5">
            <p className="text-sm sm:text-base">Your map could not be loaded. Check your internet and try again.</p>
            <button type="button" onClick={reload} className="h-11 rounded-xl bg-white px-5 text-sm font-bold text-brand-950 hover:bg-brand-50">Try again</button>
          </div>
        )}
        {!data && !hasFailed && <MapBars />}
        {stage && (
          <>
            <div className="mt-10 hidden xl:block"><RouteMap key={`${exam}-${stage.code}`} stage={stage} {...routeProps} /></div>
            <div id="route" className="mt-4 scroll-mt-20 xl:hidden"><RouteList key={`${exam}-${stage.code}`} stage={stage} isOpen={isListOpen} onOpen={() => setIsListOpen(true)} {...routeProps} /></div>
          </>
        )}
      </Night>
      {notificationSlot}

      <div className={`${WIDE} space-y-5 pt-6 lg:space-y-7 lg:pt-8`}>
        <div className="lg:hidden">{travelCard}</div>
        {stage && <LineCards stage={stage} hrefOf={hrefOf} onTick={toggleTick} openId={openLineId} onToggle={(line) => setOpenLineId(openLineId === line.id ? null : line.id)} />}
        {around(data && stage ? <SideCard data={data} stage={stage} names={names} onStage={(code) => { setStageCode(code); setOpenLineId(null); window.scrollTo({ top: 0, behavior: 'smooth' }); }} /> : null, data?.papers.length && data.mocks.length ? 6 + data.mocks.length : 5)}
      </div>
    </div>
  );
}
