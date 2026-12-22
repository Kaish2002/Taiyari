import { NextResponse } from 'next/server';
import { getClerkServerSupabase } from '@/lib/supabase/clerkServerClient';
import { UserDashboardSummary } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';
import { normalizeExamToken, resolveCanonicalTargetExam, resolveExamDisplayName, shortExamName } from '@/lib/utils/personalization';

export const dynamic = 'force-dynamic';

export async function GET() {
  const { userId: clerkUserId, supabase } = await getClerkServerSupabase();

  if (!clerkUserId) {
    return NextResponse.json(
      { error: 'Unauthorized', authenticated: false },
      { status: 401 }
    );
  }

  // Resolve internal profile UUID using the verified SECURITY DEFINER helper function
  const { data: profileId, error: profileError } = await supabase.rpc('current_user_profile_id');

  if (profileError || !profileId) {
    return NextResponse.json(
      { error: 'Profile not found', authenticated: false },
      { status: 401 }
    );
  }

  const userId = profileId;

  try {
    // 2. Compute IST Date Boundaries
    const nowIST = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
    const currentHour = nowIST.getHours();
    let greeting = 'Good Morning';
    if (currentHour >= 12 && currentHour < 17) greeting = 'Good Afternoon';
    else if (currentHour >= 17) greeting = 'Good Evening';

    const year = nowIST.getFullYear();
    const month = String(nowIST.getMonth() + 1).padStart(2, '0');
    const day = String(nowIST.getDate()).padStart(2, '0');
    const startOfTodayIST = `${year}-${month}-${day}T00:00:00+05:30`;

    // 3. Parallel Fetching of User Profile, All Active Exams, Question Attempts, and Live Forms
    const [
      profileRes,
      examsRes,
      attemptsRes,
      inProgressMockRes,
      completedMockRes,
      weakTopicsRes,
      liveFormsRes
    ] = await Promise.all([
      // A. User Profile
      supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle(),

      // B. Active Exams
      supabase
        .from('exams')
        .select('id, name, slug, short_code, short_name, syllabus')
        .eq('active', true),

      // C. All Question Attempts for current user (Scoped to user_id)
      supabase
        .from('question_attempts')
        .select('id, is_correct, created_at, topic_id, subject_id, exam_id')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),

      // D. Active In-Progress Test Attempt
      supabase
        .from('test_attempts')
        .select('id, test_id, started_at, deadline_at, status, mock_test:mock_tests(id, title, duration_minutes, total_marks, exam:exams(name, slug))')
        .eq('user_id', userId)
        .eq('status', 'in_progress')
        .order('started_at', { ascending: false })
        .limit(1)
        .maybeSingle(),

      // E. Latest Completed Mock Test Attempt (For Real Percentile)
      supabase
        .from('test_attempts')
        .select('id, test_id, score, status, submitted_at, summary')
        .eq('user_id', userId)
        .in('status', ['submitted', 'timed_out', 'completed'])
        .order('submitted_at', { ascending: false })
        .limit(1)
        .maybeSingle(),

      // F. Weak Topics from User Topic Mastery View
      supabase
        .from('user_topic_mastery')
        .select('*, topic:topics(id, name, slug), subject:subjects(name, slug), exam:exams(name, slug)')
        .eq('user_id', userId)
        .lt('accuracy', 65)
        .gt('incorrect_attempts', 0)
        .order('incorrect_attempts', { ascending: false })
        .limit(10),

      // G. Live Recruitment Forms
      supabase
        .from('live_forms')
        .select('*')
        .not('status', 'in', '("draft","archived")')
        .order('featured', { ascending: false })
        .order('application_last_date', { ascending: true })
        .limit(10),
    ]);

    const profile = profileRes.data;
    const allExams = examsRes.data || [];
    const allAttempts = attemptsRes.data || [];
    const liveForms = liveFormsRes.data || [];

    // User Display Identity
    const displayName = profile?.name
      ? profile.name.trim().split(' ')[0]
      : 'Aspirant';

    // Target Exam Resolution via Canonical Resolver
    let targetExamName = 'Select an exam';
    let targetExamSlug = '';
    let targetExamShortName = '';
    let targetExamId: string | null = null;
    let hasTargetExam = false;

    const canonicalTarget = resolveCanonicalTargetExam(profile?.target_exams, allExams as any);
    if (canonicalTarget) {
      targetExamName = canonicalTarget.canonicalName;
      targetExamSlug = canonicalTarget.canonicalSlug;
      targetExamShortName = shortExamName(canonicalTarget.exam as any);
      targetExamId = canonicalTarget.exam?.id && (allExams as any[]).some((e) => e.id === canonicalTarget.exam?.id) ? canonicalTarget.exam.id : null;
      hasTargetExam = true;
    }

    // 4. Questions Solved & Overall Accuracy Calculations
    const questionsSolved = allAttempts.length;
    let questionsSolvedToday = 0;
    let totalCorrect = 0;

    for (const att of allAttempts) {
      if (att.is_correct) totalCorrect++;
      if (att.created_at && att.created_at >= startOfTodayIST) {
        questionsSolvedToday++;
      }
    }

    const overallAccuracy = questionsSolved > 0
      ? Math.round((totalCorrect / questionsSolved) * 1000) / 10
      : null;

    let accuracyBadge: string | null = null;
    if (overallAccuracy !== null) {
      if (overallAccuracy >= 80) accuracyBadge = 'Top Tier';
      else if (overallAccuracy >= 60) accuracyBadge = 'Good Pace';
      else accuracyBadge = 'Building Foundation';
    }

    // 5. Study Streak
    const streakCount = profile?.streak_count || 0;
    const lastActiveDate = profile?.last_active_date || null;
    // Active means the user practised today (IST), not merely that a streak exists.
    const todayIST = `${year}-${month}-${day}`;
    const isStreakActive = streakCount > 0 && typeof lastActiveDate === 'string' && lastActiveDate.slice(0, 10) === todayIST;

    // 6. Mock Percentile Calculation (Strictly Real Cohort Calculation)
    let mockPercentile: {
      percentile: number | null;
      cohortSize: number | null;
      rank: number | null;
      statusText: string;
    } = {
      percentile: null,
      cohortSize: null,
      rank: null,
      statusText: 'Take a mock test to see your percentile',
    };

    if (completedMockRes.data) {
      const latestAttempt = completedMockRes.data;
      try {
        const { data: percentileData } = await supabase.rpc('get_attempt_percentile', {
          p_attempt_id: latestAttempt.id,
        });

        if (percentileData && percentileData.percentile !== null && percentileData.percentile !== undefined) {
          const p = Number(percentileData.percentile);
          mockPercentile = {
            percentile: p,
            cohortSize: percentileData.cohort_size,
            rank: percentileData.rank,
            statusText: `Top ${Math.max(1, Math.round(100 - p))}%`,
          };
        } else if (percentileData?.message) {
          mockPercentile = {
            percentile: null,
            cohortSize: percentileData.cohort_size || null,
            rank: null,
            statusText: percentileData.message,
          };
        } else {
          mockPercentile = {
            percentile: null,
            cohortSize: null,
            rank: null,
            statusText: 'Take more mocks to unlock percentile',
          };
        }
      } catch (pctErr) {
        console.error('Error fetching attempt percentile RPC:', pctErr);
        mockPercentile = {
          percentile: null,
          cohortSize: null,
          rank: null,
          statusText: 'Percentile calculation currently unavailable',
        };
      }
    }

    // 7. Continue Where You Left Off (Genuinely Personalized)
    let continuePractice: UserDashboardSummary['continuePractice'] = null;

    // Case A: Active In-Progress Mock Test Attempt (Non-Expired)
    if (inProgressMockRes.data) {
      const inProgress = inProgressMockRes.data;
      const isNotExpired = !inProgress.deadline_at || new Date(inProgress.deadline_at).getTime() > Date.now();

      if (isNotExpired) {
        const mockTest = inProgress.mock_test as any;
        const testTitle = mockTest?.title || 'Full-Length CBT Simulation';
        const examName = resolveExamDisplayName(mockTest?.exam?.name, allExams as any, targetExamName);

        const { data: attemptAnswers } = await supabase
          .from('question_attempts')
          .select('id, is_correct')
          .eq('attempt_id', inProgress.id);

        const answeredCount = attemptAnswers?.length || 0;
        const totalTestQuestions = mockTest?.total_marks ? Math.round(mockTest.total_marks / 2) : 25;
        const remaining = Math.max(0, totalTestQuestions - answeredCount);
        const progressPct = totalTestQuestions > 0 ? Math.round((answeredCount / totalTestQuestions) * 100) : 0;
        const correctCount = attemptAnswers?.filter((a) => a.is_correct).length || 0;
        const sessAcc = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : null;

        continuePractice = {
          type: 'mock_test',
          title: testTitle,
          subjectName: examName,
          sectionName: 'CBT Mock Test',
          totalQuestions: totalTestQuestions,
          completedQuestions: answeredCount,
          remainingQuestions: remaining,
          progressPercentage: Math.min(100, progressPct),
          accuracy: sessAcc,
          resumeUrl: `/mock-tests/${inProgress.test_id}/attempt`,
        };
      }
    }

    // Case B: If no active mock test, check most recent topic practice from question_attempts
    if (!continuePractice && allAttempts.length > 0) {
      const latestAttempt = allAttempts.find((a) => a.topic_id);
      if (latestAttempt && latestAttempt.topic_id) {
        // Fetch topic and subject info
        const [topicInfoRes, subjectInfoRes, topicQuestionsRes] = await Promise.all([
          supabase.from('topics').select('id, name, slug').eq('id', latestAttempt.topic_id).maybeSingle(),
          latestAttempt.subject_id
            ? supabase.from('subjects').select('id, name, slug').eq('id', latestAttempt.subject_id).maybeSingle()
            : Promise.resolve({ data: null }),
          supabase.from('questions').select('id', { count: 'exact', head: true }).eq('topic_id', latestAttempt.topic_id),
        ]);

        const topic = topicInfoRes.data;
        const subject = subjectInfoRes.data;
        const totalTopicQuestions = topicQuestionsRes.count || 20;

        // User's attempts in this specific topic
        const topicAttempts = allAttempts.filter((a) => a.topic_id === latestAttempt.topic_id);
        const distinctAnsweredQuestions = new Set(topicAttempts.map((a) => a.id)).size;
        const topicCorrect = topicAttempts.filter((a) => a.is_correct).length;
        const topicAccuracy = topicAttempts.length > 0
          ? Math.round((topicCorrect / topicAttempts.length) * 100)
          : null;

        if (distinctAnsweredQuestions < totalTopicQuestions) {
          const remaining = Math.max(0, totalTopicQuestions - distinctAnsweredQuestions);
          const progressPct = Math.round((distinctAnsweredQuestions / totalTopicQuestions) * 100);

          continuePractice = {
            type: 'topic',
            title: `${topic?.name || 'High-Yield Topic'} — Chapter Drill`,
            subjectName: subject?.name || 'Subject Drill',
            sectionName: 'Practice Drill',
            totalQuestions: totalTopicQuestions,
            completedQuestions: distinctAnsweredQuestions,
            remainingQuestions: remaining,
            progressPercentage: Math.min(100, progressPct),
            accuracy: topicAccuracy,
            resumeUrl: `/pyqs/practice?exam=${targetExamSlug}&topic=${latestAttempt.topic_id}`,
          };
        }
      }
    }

    // 8. Recommended Drill: a real weak topic for the target exam, else a high-yield
    // topic from the target exam's own syllabus. Never another exam's topic.
    let recommendedDrill: UserDashboardSummary['recommendedDrill'] = null;
    const drillUrlFor = (topicIdOrName: string) =>
      `/pyqs/practice?exam=${targetExamSlug}&topic=${encodeURIComponent(topicIdOrName)}`;

    const weakRows: any[] = (weakTopicsRes.data as any[]) || [];
    const weak =
      weakRows.find((w) => w?.topic?.name && hasTargetExam && (w.exam_id === targetExamId || w.exam?.slug === targetExamSlug)) ||
      (!hasTargetExam ? weakRows.find((w) => w?.topic?.name) : null);

    if (weak) {
      recommendedDrill = {
        isPersonalized: true,
        topicName: weak.topic.name,
        subjectName: weak.subject?.name || undefined,
        accuracy: Math.round(Number(weak.accuracy || 0)),
        drillUrl: drillUrlFor(weak.topic_id || weak.topic.name),
        badgeText: `Weak topic · ${Math.round(Number(weak.accuracy || 0))}% accuracy`,
      };
    } else if (hasTargetExam && targetExamId) {
      const { data: sections } = await supabase
        .from('exam_sections')
        .select('name, display_order, topics:exam_topics(id, name, is_high_yield, display_order, parent_topic_id)')
        .eq('exam_id', targetExamId)
        .eq('is_active', true)
        .order('display_order', { ascending: true });

      const candidates = ((sections as any[]) || []).flatMap((sec) =>
        ((sec.topics as any[]) || [])
          .filter((t) => t?.name && !t.parent_topic_id)
          .map((t) => ({ id: t.id as string, topic: t.name as string, section: sec.name as string, highYield: !!t.is_high_yield, order: Number(t.display_order || 0) }))
      );
      const pick = candidates.find((c) => c.highYield) || candidates.sort((x, y) => x.order - y.order)[0];

      const syllabusSection = ((canonicalTarget?.exam as any)?.syllabus?.sections || []).find(
        (sec: any) => Array.isArray(sec?.topics) && sec.topics.some((t: any) => typeof t === 'string' && t.trim())
      );
      const syllabusTopic = syllabusSection?.topics.find((t: any) => typeof t === 'string' && t.trim());

      const topicName = pick?.topic || syllabusTopic;
      if (topicName) {
        recommendedDrill = {
          isPersonalized: false,
          topicName,
          subjectName: pick?.section || syllabusSection?.name || undefined,
          accuracy: null,
          drillUrl: drillUrlFor(pick?.id || topicName),
          badgeText: pick?.highYield ? `High-yield for ${targetExamShortName}` : `Start with this ${targetExamShortName} topic`,
        };
      }
    }

    // 9. Live Recruitment Update (Real Stored Source / Live Forms)
    let liveNotification: UserDashboardSummary['liveNotification'];
    const normTargetName = normalizeExamToken(targetExamName);
    const normTargetSlug = normalizeExamToken(targetExamSlug);

    const matchedForm = liveForms.find((f) => {
      const normOrg = normalizeExamToken(f.organization || '');
      const normTitle = normalizeExamToken(f.title || '');
      const normCategory = normalizeExamToken(f.category || '');
      return (
        normOrg.includes(normTargetName) ||
        normTitle.includes(normTargetName) ||
        normOrg.includes(normTargetSlug) ||
        normTitle.includes(normTargetSlug) ||
        (normCategory && normTargetSlug.includes(normCategory))
      );
    }) || liveForms[0] || null;

    if (matchedForm) {
      const vacanciesText = matchedForm.vacancies
        ? `${typeof matchedForm.vacancies === 'number' ? matchedForm.vacancies.toLocaleString() : matchedForm.vacancies} Vacancies Announced`
        : undefined;

      const subtitle = `${vacanciesText ? vacanciesText + ' • ' : ''}Last Date: ${formatIndianDate(matchedForm.application_last_date)}`;

      liveNotification = {
        hasNotification: true,
        title: matchedForm.title,
        subtitle,
        organization: matchedForm.organization,
        vacanciesText,
        notificationUrl: `/live-forms/${matchedForm.slug}`,
        syllabusUrl: `/exams/${targetExamSlug}`,
      };
    } else {
      liveNotification = {
        hasNotification: false,
        title: `Official Notifications for ${targetExamName}`,
        subtitle: 'No active application windows currently open.',
        notificationUrl: '/live-forms',
        syllabusUrl: `/exams/${targetExamSlug}`,
      };
    }

    // 10. Assemble and Return Authoritative Dashboard Summary
    const summary: UserDashboardSummary = {
      authenticated: true,
      user: {
        id: userId,
        displayName,
        greeting,
      },
      streak: {
        count: streakCount,
        lastActiveDate,
        isStreakActive,
      },
      stats: {
        questionsSolved,
        questionsSolvedToday,
        overallAccuracy,
        accuracyBadge,
      },
      mockPercentile,
      continuePractice,
      recommendedDrill,
      liveNotification,
      targetExam: {
        name: targetExamName,
        slug: targetExamSlug,
        shortName: targetExamShortName || targetExamName,
        hasTargetExam,
      },
    };

    return NextResponse.json(summary);
  } catch (error: any) {
    console.error('Error constructing dashboard summary:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to construct dashboard summary' },
      { status: 500 }
    );
  }
}
