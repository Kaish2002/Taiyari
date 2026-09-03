/**
 * TaiyariBook — Deterministic Personalized Daily Study Plan Engine ("Today's Target")
 * 
 * Generates an explainable, database-backed, daily study checklist for competitive exam aspirants.
 * Integrates:
 * - Target exam preference & stage
 * - Weak topics (from user_topic_mastery)
 * - Recent mistakes notebook
 * - Active/resumable CBT mock tests
 * - Daily Current Affairs & retention quiz
 * - Official PYQs & sectional practice
 * - High-yield study material capsules
 */

import { Exam, UserProfile } from '@/lib/types';
import { getPrimaryTargetExam } from '@/lib/utils/personalization';

export type DailyTaskCategory = 'continue' | 'priority' | 'current_affairs' | 'practice' | 'revision';

export interface DailyStudyTask {
  id: string; // Deterministic stable key for the day
  category: DailyTaskCategory;
  categoryLabel: string;
  title: string;
  subtitle?: string;
  badge?: string;
  estimatedMinutes: number;
  priority: 'high' | 'medium' | 'low';
  href: string;
  completed: boolean;
  actionLabel: string;
  iconName: 'Play' | 'AlertTriangle' | 'Flame' | 'BookOpen' | 'Zap' | 'FileText' | 'Target' | 'RotateCcw';
}

export interface DailyStudyPlan {
  planDate: string; // YYYY-MM-DD (Asia/Kolkata IST)
  tasks: DailyStudyTask[];
  totalPlannedMinutes: number;
  completedTasksCount: number;
  totalTasksCount: number;
  progressPercentage: number;
  primaryExamName: string;
  preparationLevel: string;
  greeting: string;
}

export interface GenerateStudyPlanParams {
  profile: UserProfile | null;
  allExams: Exam[];
  activeAttempt?: {
    id: string;
    test_id: string;
    deadline_at: string | null;
    mock_test?: {
      title: string;
      duration_minutes?: number;
      exam?: { name: string; slug: string };
    };
  } | null;
  weakTopics?: Array<{
    topic_id?: string;
    topic_name: string;
    subject_name: string;
    incorrect_count: number;
    accuracy: number;
  }>;
  recentMistakesCount?: number;
  dueRevisionQuestionsCount?: number;
  repeatedMistakesCount?: number;
  latestCurrentAffairs?: {
    id: string;
    title: string;
    slug: string;
    published_date?: string;
  } | null;
  todayQuizAvailable?: boolean;
  persistedCompletedTaskKeys?: Set<string>;
  hasCompletedQuizToday?: boolean;
}

/**
 * Returns today's effective plan date in Indian Standard Time (Asia/Kolkata).
 * Ensures consistency across server and client regardless of user's browser timezone.
 */
export function getEffectivePlanDate(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

/**
 * Returns a contextual day greeting based on Indian Standard Time.
 */
export function getContextualGreeting(name?: string | null): string {
  const istHour = parseInt(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).format(new Date()),
    10
  );

  let timeOfDay = 'Good morning';
  if (istHour >= 12 && istHour < 17) {
    timeOfDay = 'Good afternoon';
  } else if (istHour >= 17) {
    timeOfDay = 'Good evening';
  }

  const firstName = name ? name.trim().split(' ')[0] : 'Aspirant';
  return `${timeOfDay}, ${firstName} 👋`;
}

/**
 * Deterministically constructs today's personalized study targets.
 */
export function generateDailyStudyPlan(params: GenerateStudyPlanParams): DailyStudyPlan {
  const {
    profile,
    allExams,
    activeAttempt,
    weakTopics = [],
    recentMistakesCount = 0,
    dueRevisionQuestionsCount = 0,
    repeatedMistakesCount = 0,
    latestCurrentAffairs,
    todayQuizAvailable = true,
    persistedCompletedTaskKeys = new Set(),
    hasCompletedQuizToday = false,
  } = params;

  const planDate = getEffectivePlanDate();
  const primaryExam = getPrimaryTargetExam(profile?.target_exams, allExams);
  const prepLevel = profile?.preparation_level || 'intermediate';
  const tasks: DailyStudyTask[] = [];

  // Helper to check completion
  const isCompleted = (key: string, autoCondition = false) => {
    return persistedCompletedTaskKeys.has(key) || autoCondition;
  };

  // --------------------------------------------------------------------------
  // 1. ACTIVE / RESUMABLE CBT MOCK TEST (Highest Priority if valid & in-time)
  // --------------------------------------------------------------------------
  if (activeAttempt && activeAttempt.deadline_at) {
    const remainingMs = new Date(activeAttempt.deadline_at).getTime() - Date.now();
    if (remainingMs > 0) {
      const remMinutes = Math.max(5, Math.round(remainingMs / 60000));
      const taskId = `continue_mock_${activeAttempt.test_id}_${planDate}`;
      tasks.push({
        id: taskId,
        category: 'continue',
        categoryLabel: '⚡ Continue Test',
        title: `Continue ${activeAttempt.mock_test?.title || 'Mock Examination'}`,
        subtitle: `${remMinutes} min remaining before auto-submission deadline`,
        badge: 'In Progress',
        estimatedMinutes: remMinutes,
        priority: 'high',
        href: `/mock-tests/${activeAttempt.test_id}/attempt`,
        completed: isCompleted(taskId),
        actionLabel: 'Resume Test',
        iconName: 'Play',
      });
    }
  }

  // --------------------------------------------------------------------------
  // 2. HIGH PRIORITY — SPACED REVISION & WEAK TOPIC DRILLS
  // --------------------------------------------------------------------------
  if (dueRevisionQuestionsCount > 0) {
    const revisionTaskId = `spaced_revision_${planDate}`;
    const taskCount = Math.min(dueRevisionQuestionsCount, 10);
    tasks.push({
      id: revisionTaskId,
      category: 'priority',
      categoryLabel: '🧠 Spaced Revision',
      title: `Review ${taskCount} Questions Due for Revision`,
      subtitle: `${repeatedMistakesCount > 0 ? `${repeatedMistakesCount} repeated mistakes • ` : ''}Active recall spaced repetition drill`,
      badge: 'Spaced Recall',
      estimatedMinutes: 15,
      priority: 'high',
      href: '/revision',
      completed: isCompleted(revisionTaskId),
      actionLabel: 'Start Revision',
      iconName: 'RotateCcw',
    });
  }

  if (weakTopics.length > 0) {
    const topWeak = weakTopics[0];
    const taskId = `weak_topic_${topWeak.topic_id || 'top'}_${planDate}`;
    const minutes = prepLevel === 'beginner' ? 15 : 20;

    tasks.push({
      id: taskId,
      category: 'priority',
      categoryLabel: '🔥 Priority Focus',
      title: `Solve 10 questions in ${topWeak.topic_name}`,
      subtitle: `${topWeak.subject_name} • Accuracy: ${topWeak.accuracy}% (${topWeak.incorrect_count} errors)`,
      badge: 'Weak Area',
      estimatedMinutes: minutes,
      priority: 'high',
      href: primaryExam
        ? `/exams/${primaryExam.slug}`
        : `/pyqs/practice`,
      completed: isCompleted(taskId),
      actionLabel: 'Start Drill',
      iconName: 'Target',
    });
  } else if (recentMistakesCount >= 3) {
    const taskId = `mistakes_vault_retry_${planDate}`;
    tasks.push({
      id: taskId,
      category: 'priority',
      categoryLabel: '🔥 Priority Focus',
      title: `Review & retry ${Math.min(recentMistakesCount, 5)} questions in Mistakes Notebook`,
      subtitle: 'Reinforce concepts from previously incorrect attempts',
      badge: 'Error Review',
      estimatedMinutes: 15,
      priority: 'high',
      href: '#vault',
      completed: isCompleted(taskId),
      actionLabel: 'Open Vault',
      iconName: 'RotateCcw',
    });
  }

  // --------------------------------------------------------------------------
  // 3. STAY UPDATED — DAILY CURRENT AFFAIRS
  // --------------------------------------------------------------------------
  const caReadTaskId = `ca_read_${planDate}`;
  const caTitle = latestCurrentAffairs?.title
    ? `Read Today's Current Affairs: "${latestCurrentAffairs.title.slice(0, 48)}..."`
    : "Read Today's Daily Current Affairs Digest";

  tasks.push({
    id: caReadTaskId,
    category: 'current_affairs',
    categoryLabel: '📰 Stay Updated',
    title: caTitle,
    subtitle: 'Daily national, economy, and international exam-relevant updates',
    badge: 'Daily Habit',
    estimatedMinutes: 15,
    priority: 'medium',
    href: latestCurrentAffairs?.slug
      ? `/current-affairs/${latestCurrentAffairs.slug}`
      : '/current-affairs',
    completed: isCompleted(caReadTaskId),
    actionLabel: 'Read Digest',
    iconName: 'BookOpen',
  });

  // Daily CA 10-Q Retention Quiz
  if (todayQuizAvailable) {
    const caQuizTaskId = `ca_quiz_${planDate}`;
    tasks.push({
      id: caQuizTaskId,
      category: 'current_affairs',
      categoryLabel: '📰 Stay Updated',
      title: 'Attempt 10-Question Daily Retention Quiz',
      subtitle: 'Test memory of key facts and figures with instant scoring',
      badge: 'Daily Habit',
      estimatedMinutes: 10,
      priority: 'medium',
      href: `/current-affairs/quiz?date=${planDate}`,
      completed: isCompleted(caQuizTaskId, hasCompletedQuizToday),
      actionLabel: 'Take Quiz',
      iconName: 'Zap',
    });
  }

  // --------------------------------------------------------------------------
  // 4. EXAM-SPECIFIC PRACTICE / PYQ SHIFT DRILL
  // --------------------------------------------------------------------------
  const examSlug = primaryExam?.slug || 'ssc';
  const examName = primaryExam?.name || 'Competitive Exams';
  const practiceTaskId = `practice_pyq_${examSlug}_${planDate}`;
  const pyqMinutes = prepLevel === 'advanced' ? 25 : 20;

  tasks.push({
    id: practiceTaskId,
    category: 'practice',
    categoryLabel: '🎯 Target Practice',
    title: `Solve ${examName} Previous Year Questions`,
    subtitle: `Real examination shift papers with step-by-step solutions`,
    badge: primaryExam ? primaryExam.short_code || 'Target Exam' : 'PYQ Series',
    estimatedMinutes: pyqMinutes,
    priority: 'medium',
    href: primaryExam ? `/exams/${primaryExam.slug}/pyq` : '/pyqs',
    completed: isCompleted(practiceTaskId),
    actionLabel: 'Solve Shift Papers',
    iconName: 'Flame',
  });

  // --------------------------------------------------------------------------
  // 5. DAILY REVISION / FORMULA SHEET
  // --------------------------------------------------------------------------
  const revisionTaskId = `revision_capsule_${examSlug}_${planDate}`;
  tasks.push({
    id: revisionTaskId,
    category: 'revision',
    categoryLabel: '💡 High-Yield Revision',
    title: `Revise Formula Sheets & Summary Capsules`,
    subtitle: 'Download and review curated PDF reference sheets',
    badge: 'Quick Notes',
    estimatedMinutes: 10,
    priority: 'low',
    href: '/study-material',
    completed: isCompleted(revisionTaskId),
    actionLabel: 'Open Notes',
    iconName: 'FileText',
  });

  // --------------------------------------------------------------------------
  // TOTALS & PROGRESS
  // --------------------------------------------------------------------------
  const totalPlannedMinutes = tasks.reduce((sum, t) => sum + t.estimatedMinutes, 0);
  const completedTasksCount = tasks.filter((t) => t.completed).length;
  const totalTasksCount = tasks.length;
  const progressPercentage = totalTasksCount > 0 ? Math.round((completedTasksCount / totalTasksCount) * 100) : 0;

  return {
    planDate,
    tasks,
    totalPlannedMinutes,
    completedTasksCount,
    totalTasksCount,
    progressPercentage,
    primaryExamName: examName,
    preparationLevel: prepLevel,
    greeting: getContextualGreeting(profile?.name),
  };
}
