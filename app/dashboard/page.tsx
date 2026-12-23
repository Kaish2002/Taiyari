'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { AnswerReview } from '@/components/dashboard/AnswerReview';
import { DashboardTop } from '@/components/dashboard/DashboardTop';
import { Marksheet, type MarksheetFact } from '@/components/dashboard/Marksheet';
import { TestsTaken } from '@/components/dashboard/TestsTaken';
import { RunningTest, TodaysPlan } from '@/components/dashboard/TodaysPlan';
import { useDashboard, type Dashboard } from '@/components/dashboard/useDashboard';
import { useAuth } from '@/lib/context/AuthContext';
import { studyTime } from '@/lib/dashboard/results';
import { launchedHubFor } from '@/lib/exams/launchedExams';
import { STAGE_CHOICES } from '@/lib/onboarding/questions';
import { describeTargets, targetLabel } from '@/lib/onboarding/targets';
import { EXAM_SUBJECTS } from '@/lib/practice/practiceLinks';

const PAGE = 'min-h-screen bg-brand-100 pb-10 text-slate-900 max-lg:-mb-16 lg:pb-16';

function greeting(): string {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

/** The numbers beside the accuracy. A new student has none. */
function marksheetFacts({ answered, seconds, tests }: Dashboard): MarksheetFact[] {
  if (answered === 0 && tests.length === 0) return [];
  const best = tests.filter((test) => test.kind === 'mock' && test.maxMarks).sort((a, b) => b.marks / b.maxMarks! - a.marks / a.maxMarks!)[0];
  return [
    { label: 'Questions', value: answered.toLocaleString('en-IN') },
    { label: 'Tests', value: String(tests.length) },
    { label: 'Study time', value: studyTime(seconds) },
    ...(best ? [{ label: 'Best mock', value: `${Number(best.marks.toFixed(1))}/${best.maxMarks}` }] : []),
  ];
}

function Skeleton() {
  return (
    <div role="status" className={PAGE}>
      <span className="sr-only">Loading your dashboard</span>
      <div className="h-[226px] bg-brand-950 sm:h-[250px] lg:h-[172px]" />
      <div className="mx-auto max-w-7xl animate-pulse px-4 pt-5 sm:px-6 sm:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-8 lg:px-8">
        <div className="space-y-2.5">
          <div className="mb-3 h-9 w-40 rounded-lg bg-brand-200" />
          {[0, 1, 2].map((i) => <div key={i} className="h-[76px] rounded-[14px] bg-white" />)}
        </div>
        <div className="mt-7 h-[380px] rounded-[18px] bg-white lg:mt-0" />
      </div>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={`${PAGE} flex items-center justify-center px-4`}>
      <div className="w-full max-w-sm space-y-4 rounded-[18px] bg-white p-6 text-center">
        <h1 className="font-display text-xl font-extrabold">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export default function StudentDashboardPage() {
  const { profile, user, loading, setIsProfileModalOpen, refreshSession } = useAuth();
  const stored = profile?.target_exams ?? [];
  const { data, hasFailed, reload, toggleTask } = useDashboard(profile?.id, stored);

  if (!loading && !profile && !user) {
    return (
      <Notice title="Sign in to see your dashboard">
        <Link href="/auth/login?redirect=/dashboard" className="flex h-12 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white hover:bg-brand-700">Sign in</Link>
        <Link href="/auth/signup?redirect=/dashboard" className="flex h-12 items-center justify-center rounded-xl border-2 border-slate-300 text-sm font-bold hover:bg-slate-50">Create a free account</Link>
      </Notice>
    );
  }
  if ((hasFailed && !data) || (!loading && !profile)) {
    return (
      <Notice title="Your dashboard could not be loaded">
        <p className="text-sm text-slate-600">Check your internet and try again.</p>
        <button type="button" onClick={profile ? reload : refreshSession} className="h-12 w-full rounded-xl bg-brand-600 text-sm font-bold text-white hover:bg-brand-700">Try again</button>
      </Notice>
    );
  }
  if (!data || !profile) return <Skeleton />;

  const targets = describeTargets(stored, data.exams);
  const examName = targets[0]?.label ?? null;
  const hub = launchedHubFor(data.exam);
  const openProfile = () => setIsProfileModalOpen(true);

  return (
    <div className={PAGE}>
      <DashboardTop
        greeting={greeting()}
        firstName={(profile.name || 'Student').split(' ')[0]}
        exams={targetLabel(targets) || 'No exam chosen yet'}
        examsShort={targetLabel(targets, true) || 'No exam yet'}
        stage={examName ? STAGE_CHOICES.find((choice) => choice.value === profile.preparation_level)?.label : undefined}
        streak={profile.streak_count || 0}
        onEdit={openProfile}
      />
      {/* On a phone the four parts stand in one column, the marksheet right after the plan */}
      <div className="mx-auto flex max-w-7xl flex-col gap-7 px-4 pt-5 sm:px-6 sm:pt-7 lg:grid lg:grid-cols-[minmax(0,1fr)_420px] lg:items-start lg:gap-8 lg:px-8">
        <div className="contents lg:block lg:space-y-8">
          <div className="order-1 space-y-5">
            {data.running && <RunningTest {...data.running} />}
            <TodaysPlan tasks={data.tasks} examName={examName} hasQuestions={data.hasQuestions} onToggle={toggleTask} onChooseExam={openProfile} />
          </div>
          <div className="order-3 empty:hidden">
            <AnswerReview mistakes={data.mistakes} saved={data.saved} savedCount={data.savedCount} dueCount={data.dueCount} nextDueAt={data.nextDueAt} forms={data.forms} openFormCount={data.openFormCount} onFormSaved={reload} />
          </div>
        </div>
        <div className="contents lg:block lg:space-y-8">
          <div className="order-2">
            <Marksheet
              examName={targetLabel(targets, true) || null}
              percent={data.percent}
              facts={marksheetFacts(data)}
              subjects={data.subjects}
              weak={data.weak}
              strong={data.strong}
              blankSubjects={hub ? EXAM_SUBJECTS[hub.key].map((subject) => subject.name) : ['Maths', 'Reasoning', 'English']}
              hasQuestions={data.hasQuestions}
            />
          </div>
          <div className="order-4 empty:hidden"><TestsTaken tests={data.tests} /></div>
        </div>
      </div>
    </div>
  );
}
