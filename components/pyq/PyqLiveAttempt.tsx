'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, PlayCircle } from 'lucide-react';
import { ExamScreen, readDeviceCopy } from '@/components/exam-screen/ExamScreen';
import { ResultView } from '@/components/mock-tests/result/ResultView';
import type { ResultMeta, ReviewAnalysis } from '@/components/mock-tests/result/types';
import { restoreAnswers, type ExamAnswers, type ExamQuestion } from '@/lib/exam/examState';
import { useAuth } from '@/lib/context/AuthContext';
import { analyseAttempt, inTestOrder } from '@/lib/mock-tests/resultAnalysis';
import { recordPracticeAttempts, type PracticeAttemptInput } from '@/lib/practice/recordPracticeAttempts';
import { attemptDurationSeconds, formatClock, type AttemptQuestion } from '@/lib/pyq/attempt';

interface PyqLiveAttemptProps {
  title: string;
  examName: string;
  examSlug: string | null;
  paperSlug: string;
  durationMinutes: number | null;
  /** Exam marking scheme used for unset marks, e.g. "SSC CGL Tier 1". */
  schemeLabel?: string | null;
  questions: AttemptQuestion[];
}

interface Run {
  startedAt: number;
  endsAt: number;
  answers: ExamAnswers;
}

/** The database takes this many answers in one call. */
const ANSWERS_PER_CALL = 200;

/** A solved paper sat as a timed test. Its answers are public, so it is marked right here. */
export function PyqLiveAttempt({ title, examName, examSlug, paperSlug, durationMinutes, schemeLabel, questions: paperQuestions }: PyqLiveAttemptProps) {
  // Numbered as in the result
  const questions = useMemo(() => inTestOrder(paperQuestions.map((q) => ({ ...q, section_name: q.section, order: q.number }))), [paperQuestions]);
  const total = attemptDurationSeconds(durationMinutes, questions.length);
  const [phase, setPhase] = useState<'intro' | 'running' | 'done'>('intro');
  const [run, setRun] = useState<Run | null>(null);
  const [result, setResult] = useState<{ meta: ResultMeta; analysis: ReviewAnalysis } | null>(null);
  const { profile, incrementStreak } = useAuth();
  /** Answers of a signed-in student that are not in their account yet. */
  const [unsaved, setUnsaved] = useState<PracticeAttemptInput[]>([]);
  const [saving, setSaving] = useState<'none' | 'busy' | 'saved' | 'failed'>('none');
  const answersKey = `taiyari_pyq_attempt_${paperSlug}`;
  const clockKey = `${answersKey}_start`;

  const examQuestions = useMemo<ExamQuestion[]>(
    () =>
      questions.map((q) => ({
        id: q.id,
        section: q.section,
        text: q.text,
        textHi: q.textHi,
        image: q.image,
        marks: q.marks,
        negative: q.negative,
        options: q.options.map((o) => ({ key: o.key, label: o.key, text: o.text, textHi: o.textHi, image: o.image })),
      })),
    [questions]
  );

  const start = () => {
    // Going on after a reload, as long as the time has not run out
    let startedAt = Date.now();
    let answers: ExamAnswers = {};
    try {
      const before = Number(window.localStorage.getItem(clockKey));
      if (before && before + total * 1000 > Date.now()) {
        startedAt = before;
        answers = restoreAnswers(examQuestions, [readDeviceCopy(answersKey)]);
      } else {
        window.localStorage.setItem(clockKey, String(startedAt));
      }
    } catch {
      // Private window: a reload starts afresh
    }
    setSaving('none');
    setRun({ startedAt, endsAt: startedAt + total * 1000, answers });
    setPhase('running');
  };

  /** The answers count for the student's progress, like those of a practice. */
  const save = async (attempts: PracticeAttemptInput[]) => {
    if (attempts.length === 0) return;
    setSaving('busy');
    const left = [...attempts];
    while (left.length > 0) {
      const result = await recordPracticeAttempts(left.slice(0, ANSWERS_PER_CALL));
      if (!result) break;
      left.splice(0, ANSWERS_PER_CALL);
    }
    setUnsaved(left);
    setSaving(left.length === 0 ? 'saved' : 'failed');
    if (left.length < attempts.length) incrementStreak();
  };

  const finish = async (answers: ExamAnswers, isTimeUp: boolean) => {
    if (profile) {
      save(questions.flatMap((q) => {
        const answer = answers[q.id];
        // The database can't mark a question whose right answer is not known yet
        return answer?.selectedOption && q.correct ? [{ questionId: q.id, selectedOption: answer.selectedOption, timeSpentSeconds: answer.timeSpentSeconds, source: 'pyq' as const }] : [];
      }));
    }
    const analysis = analyseAttempt({
      questions: questions.map((q) => ({
        id: q.id,
        order: q.order,
        section_name: q.section,
        marks: q.marks,
        negative_marks: q.negative,
        question_text: q.text,
        question_text_hi: q.textHi,
        question_image: q.image,
        explanation: q.explanation,
        explanation_hi: q.explanationHi,
        explanation_image: q.explanationImage,
        correct_option: q.correct,
        difficulty: q.difficulty,
        section_id: q.sectionId,
        exam_topic_id: q.topicId,
        topic_id: q.topicId,
        topic_name: q.topic,
        selected_option: answers[q.id]?.selectedOption ?? null,
        time_spent_seconds: answers[q.id]?.timeSpentSeconds ?? 0,
        marked_for_review: answers[q.id]?.markedForReview ?? false,
        options: q.options.map((o) => ({ option_key: o.key, option_text: o.text, option_text_hi: o.textHi, option_image: o.image })),
      })),
    });
    try {
      window.localStorage.removeItem(clockKey);
      window.localStorage.removeItem(answersKey);
    } catch {
      // Nothing was stored
    }
    setResult({
      analysis,
      meta: {
        testId: paperSlug,
        title,
        examName,
        examSlug,
        durationMinutes: Math.round(total / 60),
        timeTakenSeconds: Math.min(total, Math.round((Date.now() - (run?.startedAt ?? Date.now())) / 1000)),
        submittedAt: null,
        timedOut: isTimeUp,
        previousScore: null,
        cohort: null,
      },
    });
    setPhase('done');
    window.scrollTo({ top: 0 });
  };

  const marking = useMemo(() => {
    const marks = new Set(questions.map((q) => q.marks));
    const negs = new Set(questions.map((q) => q.negative));
    const m = marks.size === 1 ? `+${[...marks][0]}` : 'Per question';
    const n = negs.size === 1 ? ([...negs][0] ? `−${[...negs][0]}` : 'No negative') : 'varies';
    return `${m} / ${n}`;
  }, [questions]);

  if (phase === 'intro') {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl">
          <Link href="/pyqs" className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-3.5 w-3.5" /> All papers
          </Link>
          <div className="mt-4 overflow-hidden rounded-3xl bg-white ring-1 ring-slate-200">
            <div className="bg-navy-950 px-6 py-7 text-white sm:px-8">
              <p className="text-xs font-bold uppercase tracking-wider text-saffron-300">Attempt live · {examName}</p>
              <h1 className="mt-2 font-display text-2xl font-extrabold leading-tight sm:text-3xl">{title}</h1>
            </div>
            <dl className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 text-center">
              {[
                { label: 'Questions', value: questions.length },
                { label: 'Time', value: formatClock(total) },
                { label: 'Marking', value: marking },
              ].map((s) => (
                <div key={s.label} className="px-3 py-4">
                  <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{s.label}</dt>
                  <dd className="mt-1 font-display text-base font-extrabold text-slate-900 sm:text-lg">{s.value}</dd>
                </div>
              ))}
            </dl>
            <ul className="space-y-2 px-6 py-6 text-sm text-slate-600 sm:px-8">
              <li>• The timer starts when you press Start and the paper submits itself when time runs out.</li>
              <li>• Move freely between questions, mark ones to revisit, and change answers until you submit.</li>
              <li>• After submitting you’ll see your score, your mistakes, the topics to fix and every solution.</li>
              {schemeLabel && <li>• Marking follows the standard {schemeLabel} scheme.</li>}
              <li>• {profile ? 'Your answers are saved to your account and count for your progress.' : 'The result stays on this page only. Sign in first if you want your answers to count for your progress.'}</li>
            </ul>
            <div className="flex flex-wrap gap-3 px-6 pb-7 sm:px-8">
              <button
                type="button"
                onClick={start}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-sm shadow-brand-600/30 hover:bg-brand-700"
              >
                <PlayCircle className="h-4 w-4" /> Start attempt
              </button>
              <Link
                href={`/pyqs/${paperSlug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-200"
              >
                View paper instead
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'running' && run) {
    return (
      <ExamScreen
        title={title}
        candidate={examName}
        questions={examQuestions}
        initialAnswers={run.answers}
        endsAt={run.endsAt}
        storageKey={answersKey}
        onSubmit={finish}
      />
    );
  }

  if (!result) return null;
  const button = 'inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold';
  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-slate-900">{title}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={start} className={`${button} border border-slate-300 bg-white text-slate-900`}>Try again</button>
            <Link href={`/pyqs/${paperSlug}#answer-key`} className={`${button} border border-slate-300 bg-white text-slate-900`}>Answer key</Link>
            <Link href="/pyqs" className={`${button} bg-brand-600 text-white hover:bg-brand-700`}>More papers</Link>
          </div>
        </div>
        {saving !== 'none' && (
          <p role="status" className="flex flex-wrap items-center gap-3 text-sm text-slate-700">
            {saving === 'busy' ? 'Saving your answers...' : saving === 'saved' ? 'Your answers are saved and count for your progress.' : 'Your answers could not be saved. Check your internet.'}
            {saving === 'failed' && <button type="button" onClick={() => save(unsaved)} className={`${button} border border-slate-300 bg-white text-slate-900`}>Save again</button>}
          </p>
        )}
        <ResultView meta={result.meta} analysis={result.analysis} />
      </div>
    </div>
  );
}
