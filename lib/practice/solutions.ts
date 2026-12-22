export interface QuestionSolution {
  correct_option: string;
  explanation: string | null;
  explanation_hi: string | null;
  explanation_image_path: string | null;
}

const MAX_IDS = 100;

/**
 * Answers are not part of a question in the browser. This asks the server for them once
 * the student has answered. Throws when they cannot be loaded.
 */
export async function fetchSolutions(ids: string[], practiceSetId?: string): Promise<Record<string, QuestionSolution>> {
  const wanted = Array.from(new Set(ids.filter(Boolean)));
  const found: Record<string, QuestionSolution> = {};
  for (let i = 0; i < wanted.length; i += MAX_IDS) {
    const res = await fetch('/api/practice/solutions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: wanted.slice(i, i + MAX_IDS), practice_set_id: practiceSetId }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success) throw new Error(data?.error || 'The answers could not be loaded. Please try again.');
    Object.assign(found, data.solutions);
  }
  return found;
}

/** Adds the solutions to the questions they belong to; other questions stay as they are. */
export function withSolutions<T extends { id: string }>(questions: T[], solutions: Record<string, QuestionSolution>): T[] {
  return questions.map((q) => (solutions[q.id] ? { ...q, ...solutions[q.id] } : q));
}

/** For pages that show solved questions: adds all answers. Questions still show when that fails. */
export async function addSolutions<T extends { id: string }>(questions: T[]): Promise<T[]> {
  if (questions.length === 0) return questions;
  try {
    return withSolutions(questions, await fetchSolutions(questions.map((q) => q.id)));
  } catch (err) {
    console.error('Could not load the solutions:', err);
    return questions;
  }
}
