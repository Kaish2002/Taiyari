import { launchedHubFor } from '../exams/launchedExams.ts';
import { isUuid } from '../utils/personalization.ts';

/** The columns of `exams` that are needed to name an exam. */
export interface ExamRow {
  id: string;
  name: string;
  slug: string;
  category?: { slug?: string | null } | null;
}

export interface TargetExam {
  /** The value in `profiles.target_exams`: an exam's id, or its name as text when the student typed it. */
  stored: string;
  label: string;
  /** The exam choice of the personalisation questions that it belongs to. Null for any other exam. */
  choice: string | null;
}

/** Names the stored exams, so the id of SSC and the text "SSC CGL" both read as SSC. Ids of removed exams are left out. */
export function describeTargets(stored: readonly string[], rows: readonly ExamRow[]): TargetExam[] {
  return stored.flatMap((value) => {
    const row = rows.find((exam) => exam.id === value);
    if (!row && isUuid(value)) return [];
    const slug = row?.slug ?? value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const hub = launchedHubFor({ slug, category: row?.category });
    return [{ stored: value, label: hub?.name ?? row?.name ?? value, choice: hub?.examSlugs[0] ?? null }];
  });
}

/** "SSC, NEET UG, CAT", or "SSC +2" where there is little room. */
export function targetLabel(targets: readonly TargetExam[], isShort = false): string {
  const labels = Array.from(new Set(targets.map((target) => target.label)));
  return isShort && labels.length > 1 ? `${labels[0]} +${labels.length - 1}` : labels.join(', ');
}

/** Adds an exam choice, or takes out every stored exam that belongs to it. Everything else stays. */
export function toggleChoice(stored: readonly string[], choice: string, rows: readonly ExamRow[]): string[] {
  const chosen = describeTargets(stored, rows).filter((target) => target.choice === choice).map((target) => target.stored);
  return chosen.length > 0 ? stored.filter((value) => !chosen.includes(value)) : [...stored, choice];
}
