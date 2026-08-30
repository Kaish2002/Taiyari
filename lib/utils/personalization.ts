/**
 * TaiyariBook Data-Driven Personalization & Demographic Engine
 */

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
 * Normalizes an exam identifier or title into comparable tokens.
 */
function normalizeExamToken(token: string): string {
  return token.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Checks if a content item's exam identifier matches any of the user's target exams.
 */
/**
 * Checks if a content item's exam identifier matches any of the user's target exams.
 */
export function isExamMatchingTarget(
  itemExamIdentifier: string | string[] | null | undefined,
  targetExams: string[]
): boolean {
  if (!itemExamIdentifier || !targetExams || targetExams.length === 0) return false;
  
  const identifiers = Array.isArray(itemExamIdentifier) ? itemExamIdentifier : [itemExamIdentifier];
  
  return identifiers.some((ident) => {
    if (!ident) return false;
    const normalizedItem = normalizeExamToken(ident);
    return targetExams.some((target) => {
      const normalizedTarget = normalizeExamToken(target);
      return normalizedItem.includes(normalizedTarget) || normalizedTarget.includes(normalizedItem);
    });
  });
}

/**
 * Reusable ranking engine:
 * Re-orders a list of content items (Mock Tests, PYQs, Live Forms, Current Affairs, etc.)
 * so that items matching the user's target exams appear first, followed by general active items.
 * Guarantees no duplicate items and provides a seamless generalized fallback if no preferences are set.
 */
export function rankContentByPreferences<T>(
  items: T[],
  targetExams: string[] | null | undefined,
  getExamIdentifier: (item: T) => string | string[] | null | undefined
): T[] {
  if (!items || items.length === 0) return [];
  if (!targetExams || targetExams.length === 0) return items;

  const matched: T[] = [];
  const unmatched: T[] = [];
  const seenIds = new Set<string>();

  items.forEach((item) => {
    const identifier = getExamIdentifier(item);
    const idKey = (item as any)?.id || JSON.stringify(item);

    if (seenIds.has(idKey)) return;
    seenIds.add(idKey);

    if (isExamMatchingTarget(identifier, targetExams)) {
      matched.push(item);
    } else {
      unmatched.push(item);
    }
  });

  return [...matched, ...unmatched];
}

/**
 * Formats a list of target exams into human-readable text for UI badges and greetings.
 */
export function formatTargetExamsLabel(targetExams: string[] | null | undefined): string {
  if (!targetExams || targetExams.length === 0) {
    return 'All Competitive Exams';
  }
  if (targetExams.length === 1) {
    return targetExams[0];
  }
  if (targetExams.length === 2) {
    return `${targetExams[0]} & ${targetExams[1]}`;
  }
  return `${targetExams.slice(0, 2).join(', ')} +${targetExams.length - 2} more`;
}
