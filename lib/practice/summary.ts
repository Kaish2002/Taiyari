export interface AnsweredQuestion {
  outcome: 'right' | 'wrong' | 'skipped' | 'unknown';
  seconds: number;
  topicId: string | null;
  topicName: string | null;
  sectionId: string | null;
}

export interface TopicResult {
  id: string | null;
  name: string;
  sectionId: string | null;
  answered: number;
  right: number;
}

/** Totals of a practice session. Topics are listed weakest first. */
export function summarizePractice(questions: AnsweredQuestion[]) {
  const answered = questions.filter((q) => q.outcome === 'right' || q.outcome === 'wrong');
  const topics = new Map<string, TopicResult>();
  for (const q of answered) {
    if (!q.topicName) continue;
    const key = q.topicId || q.topicName;
    const topic = topics.get(key) || { id: q.topicId, name: q.topicName, sectionId: q.sectionId, answered: 0, right: 0 };
    topic.answered += 1;
    if (q.outcome === 'right') topic.right += 1;
    topics.set(key, topic);
  }
  const count = (outcome: AnsweredQuestion['outcome']) => questions.filter((q) => q.outcome === outcome).length;
  return {
    answered: answered.length,
    right: count('right'),
    wrong: count('wrong'),
    skipped: count('skipped'),
    averageSeconds: answered.length ? Math.round(answered.reduce((sum, q) => sum + q.seconds, 0) / answered.length) : 0,
    topics: Array.from(topics.values()).sort((a, b) => a.right / a.answered - b.right / b.answered || b.answered - a.answered),
  };
}
