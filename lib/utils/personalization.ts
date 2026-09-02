/**
 * TaiyariBook Data-Driven Personalization & Demographic Engine
 */
import { Exam } from '@/lib/types';

/**
 * Calculates real-time integer age from a Date of Birth string (YYYY-MM-DD) or Date object.
 * Storing DOB instead of a static age ensures accuracy as time passes.
 */
export function calculateAge(dob: string | Date | null | undefined): number | null {
  if (!dob) return null;
  const birthDate = new Date(dob);
  if (isNaN(birthDate.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  return age >= 0 ? age : null;
}

/**
 * Normalizes an exam identifier or title into comparable alphanumeric tokens.
 */
function normalizeExamToken(token: string): string {
  return token.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Resolves a single exam identifier (UUID, slug, or name) to a full Exam object from the loaded exams list.
 */
export function resolveExam(
  identifier: string | null | undefined,
  allExams: Exam[]
): Exam | null {
  if (!identifier || !allExams || allExams.length === 0) return null;
  const cleanId = identifier.trim().toLowerCase();
  
  return (
    allExams.find(
      (e) =>
        e.id === identifier ||
        e.slug.toLowerCase() === cleanId ||
        e.name.toLowerCase() === cleanId ||
        (e.short_code && e.short_code.toLowerCase() === cleanId)
    ) || null
  );
}

/**
 * Resolves a list of user target exam identifiers (UUIDs, slugs, or names) into full Exam objects.
 */
export function resolveTargetExams(
  targetExamIds: string[] | null | undefined,
  allExams: Exam[]
): Exam[] {
  if (!targetExamIds || targetExamIds.length === 0) {
    return [];
  }

  const resolved: Exam[] = [];
  const seenIds = new Set<string>();

  targetExamIds.forEach((target) => {
    if (!target) return;
    const exam = allExams && allExams.length > 0 ? resolveExam(target, allExams) : null;
    if (exam && !seenIds.has(exam.id)) {
      seenIds.add(exam.id);
      resolved.push(exam);
    } else if (!exam) {
      // If it's a custom string (e.g. "GATE", "CAT", "DSSSB") and not a raw UUID, construct a lightweight Exam
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(target);
      if (!isUuid && target.trim() && !seenIds.has(target)) {
        seenIds.add(target);
        resolved.push({
          id: target,
          name: target,
          slug: target.toLowerCase().replace(/[^a-z0-9]/g, '-'),
          category_id: 'custom',
          description: `${target} Examination`,
          syllabus: {},
          exam_pattern: {},
          eligibility: 'As per official notification',
          selection_process: 'As per official pattern',
          active: true,
          icon_url: '/logo.png',
          created_at: new Date().toISOString(),
        });
      }
    }
  });

  return resolved;
}

/**
 * Returns the primary (first) resolved Target Exam for the user, or null.
 */
export function getPrimaryTargetExam(
  targetExamIds: string[] | null | undefined,
  allExams: Exam[]
): Exam | null {
  const resolved = resolveTargetExams(targetExamIds, allExams);
  return resolved.length > 0 ? resolved[0] : null;
}

/**
 * Checks if a content item's exam identifier matches any of the user's target exams.
 * Accurately matches against exam UUIDs, slugs, full names, short codes, and descriptive keywords.
 */
export function isExamMatchingTarget(
  itemExamIdentifier: string | string[] | null | undefined,
  targetExams: string[],
  allExams?: Exam[]
): boolean {
  if (!itemExamIdentifier || !targetExams || targetExams.length === 0) return false;

  const identifiers = Array.isArray(itemExamIdentifier) ? itemExamIdentifier : [itemExamIdentifier];
  const resolvedTargets = allExams ? resolveTargetExams(targetExams, allExams) : [];

  // Build target tokens pool (including resolved names, slugs, IDs)
  const targetTokens: string[] = [];
  targetExams.forEach((t) => {
    if (t) targetTokens.push(normalizeExamToken(t));
  });
  resolvedTargets.forEach((re) => {
    targetTokens.push(normalizeExamToken(re.id));
    targetTokens.push(normalizeExamToken(re.slug));
    targetTokens.push(normalizeExamToken(re.name));
    if (re.short_code) targetTokens.push(normalizeExamToken(re.short_code));
  });

  return identifiers.some((ident) => {
    if (!ident) return false;
    const normalizedItem = normalizeExamToken(ident);
    return targetTokens.some((tToken) => {
      if (!tToken) return false;
      return (
        normalizedItem === tToken ||
        normalizedItem.includes(tToken) ||
        tToken.includes(normalizedItem)
      );
    });
  });
}

/**
 * Reusable ranking engine:
 * Re-orders a list of content items (Mock Tests, PYQs, Live Forms, Current Affairs, etc.)
 * so that items matching the user's target exams appear first, followed by general active items.
 * Guarantees no duplicate items and provides a seamless generalized fallback if no preferences are set.
 */
export function rankContentByPreferences<T extends { id?: string }>(
  items: T[],
  targetExams: string[] | null | undefined,
  getExamIdentifier: (item: T) => string | string[] | null | undefined,
  allExams?: Exam[]
): T[] {
  if (!items || items.length === 0) return [];
  if (!targetExams || targetExams.length === 0) return items;

  const matched: T[] = [];
  const unmatched: T[] = [];
  const seenIds = new Set<string>();

  items.forEach((item) => {
    const identifier = getExamIdentifier(item);
    const idKey = item?.id || JSON.stringify(item);

    if (seenIds.has(idKey)) return;
    seenIds.add(idKey);

    if (isExamMatchingTarget(identifier, targetExams, allExams)) {
      matched.push(item);
    } else {
      unmatched.push(item);
    }
  });

  return [...matched, ...unmatched];
}

/**
 * Formats a list of target exams into human-readable text for UI badges and greetings.
 * Automatically resolves UUIDs to real exam names if allExams is provided or if names are already resolved.
 */
export function formatTargetExamsLabel(
  targetExams: string[] | null | undefined,
  allExams?: Exam[]
): string {
  if (!targetExams || targetExams.length === 0) {
    return 'All Competitive Exams';
  }

  const names: string[] = [];
  targetExams.forEach((t) => {
    if (!t) return;
    if (allExams && allExams.length > 0) {
      const resolved = resolveExam(t, allExams);
      if (resolved) {
        names.push(resolved.name);
        return;
      }
    }
    // If it is a UUID and wasn't resolved, skip raw UUID display
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t);
    if (!isUuid) {
      names.push(t);
    }
  });

  if (names.length === 0) {
    return 'All Competitive Exams';
  }

  if (names.length === 1) {
    return names[0];
  }
  if (names.length === 2) {
    return `${names[0]} & ${names[1]}`;
  }
  return `${names.slice(0, 2).join(', ')} +${names.length - 2} more`;
}
