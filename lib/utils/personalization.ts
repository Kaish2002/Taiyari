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
export function normalizeExamToken(token: string | null | undefined): string {
  if (!token) return '';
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

/**
 * Resolved target exam information including canonical naming and metadata.
 */
export interface CanonicalTargetExamInfo {
  exam: Exam | null;
  canonicalName: string;
  canonicalSlug: string;
  isCustom: boolean;
}

/**
 * Resolves the primary canonical target exam for an authenticated user.
 * Returns null if the user has not selected a target exam.
 */
export function resolveCanonicalTargetExam(
  targetExamIds: string[] | null | undefined,
  allExams: Exam[]
): CanonicalTargetExamInfo | null {
  if (!targetExamIds || targetExamIds.length === 0) {
    return null;
  }

  const rawFirstTarget = targetExamIds[0]?.trim();
  if (!rawFirstTarget) {
    return null;
  }

  const resolved = resolveExam(rawFirstTarget, allExams);
  if (resolved) {
    return {
      exam: resolved,
      canonicalName: resolved.name,
      canonicalSlug: resolved.slug,
      isCustom: resolved.category_id === 'custom',
    };
  }

  // If not found in database taxonomy, check if it's a known raw name
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawFirstTarget);
  if (isUuid) {
    // Unresolved UUID with no matching record in database
    return null;
  }

  // Valid custom target exam (e.g. "UPPCS", "GATE", "CAT")
  const slug = rawFirstTarget.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  return {
    exam: {
      id: rawFirstTarget,
      name: rawFirstTarget,
      slug,
      category_id: 'custom',
      description: `${rawFirstTarget} Examination`,
      syllabus: {},
      exam_pattern: {},
      eligibility: 'As per official notification',
      selection_process: 'As per official pattern',
      active: true,
      icon_url: '/logo.png',
      created_at: new Date().toISOString(),
    },
    canonicalName: rawFirstTarget,
    canonicalSlug: slug,
    isCustom: true,
  };
}

/**
 * Checks if an item strictly matches a target exam by ID, slug, exact name, or tags.
 * Prevents false-positive substring matches (e.g. 'cat' in 'education').
 */
export function isContentMatchingExam(
  targetExam: Exam | null,
  options: {
    itemExamId?: string | null;
    itemExamSlug?: string | null;
    itemExamName?: string | null;
    tags?: string[] | null;
  }
): boolean {
  if (!targetExam) return false;

  const { itemExamId, itemExamSlug, itemExamName, tags } = options;

  // 1. Direct ID match
  if (itemExamId && targetExam.id && itemExamId === targetExam.id) {
    return true;
  }

  // 2. Direct slug match
  if (itemExamSlug && targetExam.slug) {
    const cleanItemSlug = itemExamSlug.trim().toLowerCase();
    const cleanTargetSlug = targetExam.slug.trim().toLowerCase();
    if (cleanItemSlug === cleanTargetSlug) return true;
  }

  // 3. Normalized exact name match
  if (itemExamName && targetExam.name) {
    const normItemName = normalizeExamToken(itemExamName);
    const normTargetName = normalizeExamToken(targetExam.name);
    if (normItemName === normTargetName) return true;
    if (targetExam.short_code && normItemName === normalizeExamToken(targetExam.short_code)) return true;
  }

  // 4. Tags check (exact token match)
  if (tags && tags.length > 0) {
    const targetTokens = new Set([
      normalizeExamToken(targetExam.name),
      normalizeExamToken(targetExam.slug),
      targetExam.short_code ? normalizeExamToken(targetExam.short_code) : '',
    ].filter(Boolean));

    const matchesTag = tags.some((t) => {
      const normTag = normalizeExamToken(t);
      return targetTokens.has(normTag);
    });
    if (matchesTag) return true;
  }

  return false;
}

export type HomepageSectionType = 'mocks' | 'pyqs' | 'practice' | 'currentAffairs' | 'liveForms';

export interface CatalogContentData {
  mockTests?: any[];
  pyqQuestions?: any[];
  examSections?: any[];
  currentAffairs?: any[];
  liveForms?: any[];
}

/**
 * Checks if a specific homepage section has suitable content for the given target exam.
 */
export function hasSectionContent(
  targetExam: Exam | null,
  section: HomepageSectionType,
  data: CatalogContentData
): boolean {
  if (!targetExam) return false;

  switch (section) {
    case 'mocks': {
      const mocks = data.mockTests || [];
      return mocks.some((m) =>
        isContentMatchingExam(targetExam, {
          itemExamId: m.exam_id,
          itemExamSlug: m.exam?.slug,
          itemExamName: m.exam?.name,
        })
      );
    }

    case 'pyqs': {
      const questions = data.pyqQuestions || [];
      return questions.some((q) =>
        isContentMatchingExam(targetExam, {
          itemExamId: q.exam_id,
          itemExamSlug: q.exam?.slug,
          itemExamName: q.exam?.name,
        })
      );
    }

    case 'practice': {
      const sections = data.examSections || [];
      const hasSections = sections.some((sec) =>
        isContentMatchingExam(targetExam, {
          itemExamId: sec.exam_id,
          itemExamSlug: sec.exam?.slug,
          itemExamName: sec.exam?.name,
        })
      );
      if (hasSections) return true;

      // Also check syllabus sections defined on the exam object itself
      if (targetExam.syllabus?.sections && targetExam.syllabus.sections.length > 0) {
        return true;
      }
      return false;
    }

    case 'currentAffairs': {
      const caItems = data.currentAffairs || [];
      return caItems.some((ca) => {
        // Tag check
        if (
          isContentMatchingExam(targetExam, {
            tags: ca.exam_tags || [],
          })
        ) {
          return true;
        }
        // Exam relevance check
        if (ca.exam_relevance) {
          const normRel = normalizeExamToken(ca.exam_relevance);
          const normTarget = normalizeExamToken(targetExam.name);
          const normSlug = normalizeExamToken(targetExam.slug);
          if (normRel.includes(normTarget) || normRel.includes(normSlug)) {
            return true;
          }
        }
        return false;
      });
    }

    case 'liveForms': {
      const forms = data.liveForms || [];
      const normTargetName = normalizeExamToken(targetExam.name);
      const normTargetSlug = normalizeExamToken(targetExam.slug);

      return forms.some((f) => {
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
      });
    }

    default:
      return false;
  }
}

/**
 * Checks if the target exam has ANY meaningful content across the entire platform.
 * Returns true if content exists in at least one section; false if the exam has zero content anywhere.
 */
export function hasAnyExamContent(
  targetExam: Exam | null,
  data: CatalogContentData
): boolean {
  if (!targetExam) return false;

  return (
    hasSectionContent(targetExam, 'mocks', data) ||
    hasSectionContent(targetExam, 'pyqs', data) ||
    hasSectionContent(targetExam, 'practice', data) ||
    hasSectionContent(targetExam, 'currentAffairs', data) ||
    hasSectionContent(targetExam, 'liveForms', data)
  );
}
