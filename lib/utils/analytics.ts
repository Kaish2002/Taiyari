import type { MockTest, Question, UserTestAnswer, TestAttempt } from '../types';

export interface EvaluationResult {
  score: number;
  maxMarks: number;
  percentage: number;
  accuracy: number;
  totalQuestions: number;
  attempted: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  markedForReview: number;
  timeTakenSeconds: number;
  averageTimePerQuestion: number;
  unusuallyLongQuestionIds: string[];
  topicWeaknesses: { topicName: string; subjectName: string; incorrectCount: number }[];
  percentile: number;
  rankEstimate: number;
  sectionScores: Record<string, {
    totalQuestions: number;
    attempted: number;
    correct: number;
    incorrect: number;
    score: number;
    maxMarks: number;
    accuracy: number;
    timeSpentSeconds: number;
  }>;
  insights: {
    type: 'warning' | 'success' | 'info';
    title: string;
    message: string;
    actionTopic?: string;
  }[];
}

export function evaluateTestSubmission(
  mockTest: MockTest,
  questions: (Question & { section_name: string; test_marks?: number; test_negative_marks?: number })[],
  answers: Record<string, UserTestAnswer>,
  timeTakenSeconds: number
): EvaluationResult {
  let totalScore = 0;
  let maxMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let attemptedCount = 0;
  let markedCount = 0;

  const sectionScores: EvaluationResult['sectionScores'] = {};
  const unusuallyLongQuestionIds: string[] = [];
  const topicMistakesMap: Record<string, { topicName: string; subjectName: string; incorrectCount: number }> = {};

  // Group questions by section
  questions.forEach((q) => {
    const secName = q.section_name || 'General';
    if (!sectionScores[secName]) {
      sectionScores[secName] = {
        totalQuestions: 0,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        score: 0,
        maxMarks: 0,
        accuracy: 0,
        timeSpentSeconds: 0,
      };
    }

    const marks = Number(q.test_marks || q.marks || mockTest.default_positive_marks || 2.0);
    const negMarks = Number(q.test_negative_marks || q.negative_marks || mockTest.default_negative_marks || 0.5);

    maxMarks += marks;
    sectionScores[secName].totalQuestions += 1;
    sectionScores[secName].maxMarks += marks;

    const ans = answers[q.id];
    if (ans) {
      const timeSpent = ans.timeSpentSeconds || 0;
      sectionScores[secName].timeSpentSeconds += timeSpent;
      
      // Highlight questions taking unusually long (> 120s)
      if (timeSpent > 120) {
        unusuallyLongQuestionIds.push(q.id);
      }

      if (ans.markedForReview) {
        markedCount += 1;
      }

      if (ans.selectedOption) {
        attemptedCount += 1;
        sectionScores[secName].attempted += 1;

        if (ans.selectedOption === q.correct_option) {
          correctCount += 1;
          totalScore += marks;
          sectionScores[secName].correct += 1;
          sectionScores[secName].score += marks;
        } else {
          incorrectCount += 1;
          totalScore -= negMarks;
          sectionScores[secName].incorrect += 1;
          sectionScores[secName].score -= negMarks;

          // Track topic weakness
          const topicKey = q.topic?.name || q.subject?.name || 'General Concepts';
          if (!topicMistakesMap[topicKey]) {
            topicMistakesMap[topicKey] = {
              topicName: topicKey,
              subjectName: q.subject?.name || 'General',
              incorrectCount: 0,
            };
          }
          topicMistakesMap[topicKey].incorrectCount += 1;
        }
      }
    }
  });

  // Calculate overall accuracy
  const accuracy = attemptedCount > 0 ? (correctCount / attemptedCount) * 100 : 0;
  const percentage = maxMarks > 0 ? (totalScore / maxMarks) * 100 : 0;
  const averageTimePerQuestion = attemptedCount > 0 ? Math.round(timeTakenSeconds / attemptedCount) : 0;

  // Calculate section accuracies
  Object.keys(sectionScores).forEach((secKey) => {
    const sec = sectionScores[secKey];
    sec.accuracy = sec.attempted > 0 ? Math.round((sec.correct / sec.attempted) * 100) : 0;
    sec.score = Number(sec.score.toFixed(2));
  });

  // Generate rule-based diagnostic insights
  const insights: EvaluationResult['insights'] = [];

  // Insight 1: Negative marking penalty impact
  const totalNegativeLoss = incorrectCount * Number(mockTest.default_negative_marks || 0.5);
  if (totalNegativeLoss >= 4) {
    insights.push({
      type: 'warning',
      title: 'High Negative Marking Penalty',
      message: `You lost -${totalNegativeLoss.toFixed(2)} marks to ${incorrectCount} incorrect guesses. Focus on eliminating unconfident options to protect your net cutoff score.`,
    });
  } else if (accuracy >= 85) {
    insights.push({
      type: 'success',
      title: 'High Precision Discipline',
      message: `Exceptional accuracy of ${accuracy.toFixed(1)}%! Your low error rate prevents mark deductions.`,
    });
  }

  // Insight 2: Unusually long questions
  if (unusuallyLongQuestionIds.length >= 2) {
    insights.push({
      type: 'warning',
      title: 'Time Trap Alert',
      message: `You spent more than 2 minutes on ${unusuallyLongQuestionIds.length} questions. In CBT exams, skip lengthy calculations and return to them after securing easier marks.`,
    });
  }

  // Insight 3: Weakest section identification
  let lowestAcc = 101;
  let weakSecName = '';
  Object.entries(sectionScores).forEach(([sName, sData]) => {
    if (sData.attempted >= 2 && sData.accuracy < lowestAcc) {
      lowestAcc = sData.accuracy;
      weakSecName = sName;
    }
  });

  if (weakSecName && lowestAcc < 65) {
    insights.push({
      type: 'warning',
      title: `Priority Revision: ${weakSecName}`,
      message: `Your accuracy in ${weakSecName} was ${lowestAcc}%. Dedicated topic drills and formula revision can quickly recover 15-20 marks.`,
      actionTopic: weakSecName,
    });
  }

  // Percentile estimate
  const percentile = Math.min(99.8, Math.max(25.0, Number((percentage * 0.95 + accuracy * 0.15).toFixed(1))));
  const rankEstimate = Math.max(1, Math.round(1500 * (1 - percentile / 100)));

  return {
    score: Number(totalScore.toFixed(2)),
    maxMarks,
    percentage: Number(percentage.toFixed(1)),
    accuracy: Number(accuracy.toFixed(1)),
    totalQuestions: questions.length,
    attempted: attemptedCount,
    correct: correctCount,
    incorrect: incorrectCount,
    unattempted: questions.length - attemptedCount,
    markedForReview: markedCount,
    timeTakenSeconds,
    averageTimePerQuestion,
    unusuallyLongQuestionIds,
    topicWeaknesses: Object.values(topicMistakesMap).sort((a, b) => b.incorrectCount - a.incorrectCount),
    percentile,
    rankEstimate,
    sectionScores,
    insights,
  };
}
