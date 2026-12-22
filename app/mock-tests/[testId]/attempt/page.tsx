'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { randomizeQuestionsOptions } from '@/lib/utils/randomizeOptions';
import { getAttemptQuestions, saveProgress, startAttempt, submitAttempt } from '@/lib/mock-tests/attemptApi';
import { guestName, isGuest } from '@/lib/guest/guestClient';
import { isUuid } from '@/lib/utils/personalization';
import { useAuth } from '@/lib/context/AuthContext';
import { ExamScreen, readDeviceCopy } from '@/components/exam-screen/ExamScreen';
import { inTestOrder, sectionNames } from '@/lib/mock-tests/resultAnalysis';
import { restoreAnswers, type ExamAnswers, type ExamQuestion } from '@/lib/exam/examState';

interface RunningTest {
  testId: string;
  title: string;
  attemptId: string;
  endsAt: number;
  questions: ExamQuestion[];
  answers: ExamAnswers;
}

type LoadState = { kind: 'loading' } | { kind: 'problem'; title: string; text: string; canRetry: boolean } | { kind: 'ready'; test: RunningTest };

const storageKey = (attemptId: string) => `taiyari_test_attempt_${attemptId}`;

export default function MockTestAttemptPage() {
  const testParam = useParams()?.testId as string;
  const router = useRouter();
  const { profile, user, loading: authLoading, incrementStreak } = useAuth();
  const asGuest = !authLoading && !profile?.id && !user?.id && isGuest();
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    // A signed-in student's profile may still be loading
    if (authLoading || (!profile?.id && !asGuest)) return;
    let isCancelled = false;

    (async () => {
      setState({ kind: 'loading' });
      try {
        const { data: test, error } = await supabase
          .from('mock_tests')
          .select('id, title, status, duration_minutes, sections_config')
          .eq(isUuid(testParam) ? 'id' : 'slug', testParam)
          .maybeSingle();
        if (error) throw error;
        if (test?.status !== 'published') {
          if (!isCancelled) setState({ kind: 'problem', title: 'This test is not open yet', text: 'Choose another mock test for now.', canRetry: false });
          return;
        }

        const started = await startAttempt(test.id, asGuest);
        if (isCancelled) return;
        // The time ran out while the student was away; what they had answered was graded
        if (started?.finished_attempt_id) {
          router.replace(`/mock-tests/${test.id}/result/${started.finished_attempt_id}`);
          return;
        }
        const attemptId: string = started.attempt_id;
        const loaded = await getAttemptQuestions(attemptId, asGuest);
        if (isCancelled) return;
        if (!loaded?.questions?.length) {
          setState({ kind: 'problem', title: 'This test has no questions yet', text: 'Choose another mock test for now.', canRetry: false });
          return;
        }

        const questions: ExamQuestion[] = randomizeQuestionsOptions(
          inTestOrder(loaded.questions.map((q: any) => ({ ...q, order: q.question_order })), sectionNames(test.sections_config)) as any[],
          attemptId
        ).map((q: any) => ({
          id: q.id,
          section: q.section_name,
          text: q.question_text || '',
          textHi: q.question_text_hi,
          image: q.question_image,
          marks: Number(q.test_marks),
          negative: Number(q.test_negative_marks),
          options: (q.options || []).map((o: any) => ({
            key: o.canonical_key || o.option_key,
            label: o.display_label || o.option_key,
            text: o.option_text || '',
            textHi: o.option_text_hi,
            image: o.option_image,
          })),
        }));
        const answers = restoreAnswers(questions, [
          readDeviceCopy(storageKey(attemptId)),
          started.saved_answers && { answers: started.saved_answers, savedAt: Date.parse(started.saved_at) || 0 },
        ]);
        // Counted from the server's figure, so a wrong clock on the device changes nothing
        const endsAt = Date.now() + (started.seconds_left ?? test.duration_minutes * 60) * 1000;
        setState({ kind: 'ready', test: { testId: test.id, title: test.title, attemptId, endsAt, questions, answers } });
      } catch (err) {
        console.error('Could not start the test:', err);
        if (!isCancelled) setState({ kind: 'problem', title: 'The test could not be opened', text: 'Check your internet and try again. If you had started, your answers are saved.', canRetry: true });
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [testParam, profile?.id, authLoading, asGuest, attempt, router]);

  const running = state.kind === 'ready' ? state.test : null;
  const attemptId = running?.attemptId;
  const save = useCallback((answers: ExamAnswers) => saveProgress(attemptId!, answers, asGuest), [attemptId, asGuest]);
  const submit = async (answers: ExamAnswers) => {
    if (!running) return;
    await submitAttempt(running.attemptId, answers, asGuest);
    try {
      window.localStorage.removeItem(storageKey(running.attemptId));
    } catch {
      // Nothing was stored
    }
    if (profile?.id) incrementStreak();
    router.push(`/mock-tests/${running.testId}/result/${running.attemptId}`);
  };

  if (running) {
    return (
      <ExamScreen
        title={running.title}
        candidate={profile?.name || guestName() || 'Student'}
        questions={running.questions}
        initialAnswers={running.answers}
        endsAt={running.endsAt}
        storageKey={storageKey(running.attemptId)}
        onSave={save}
        onSubmit={submit}
      />
    );
  }

  const needsName = !authLoading && !profile?.id && !user?.id && !asGuest;
  if (needsName || state.kind === 'problem') {
    const problem = state.kind === 'problem' ? state : null;
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-4">
        <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">{problem ? problem.title : 'Start from the test page'}</h1>
          <p className="text-sm text-slate-600">{problem ? problem.text : 'Read the instructions and enter your name there. You do not need an account.'}</p>
          {problem?.canRetry && (
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="min-h-12 w-full rounded-xl bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700">
              Try again
            </button>
          )}
          <Link
            href={problem && !problem.canRetry ? '/mock-tests' : `/mock-tests/${testParam}`}
            className={`inline-flex min-h-12 w-full items-center justify-center rounded-xl px-4 text-sm font-bold ${problem?.canRetry ? 'border border-slate-300 text-slate-800' : 'bg-brand-600 text-white hover:bg-brand-700'}`}
          >
            {problem && !problem.canRetry ? 'All mock tests' : 'Go to the test page'}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div role="status" className="flex min-h-[70vh] flex-col items-center justify-center gap-3">
      <Loader2 className="h-8 w-8 animate-spin text-brand-600" aria-hidden="true" />
      <p className="text-sm font-semibold text-slate-600">Opening your test...</p>
    </div>
  );
}
