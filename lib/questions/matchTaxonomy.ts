import {
  resolveQuestionTaxonomyFromNodes,
  resolveStageIdFromText,
  type ExamTaxonomyNodes,
  type TaxonomySectionNode,
} from '../pyq/taxonomyResolver.ts';

/** The parts of an uploaded question that say where it belongs. */
export interface TaxonomyHints {
  section_id?: string | null;
  exam_topic_id?: string | null;
  section_name?: string | null;
  subject_slug?: string | null;
  topic_slug?: string | null;
  subtopic?: string | null;
  tier?: string | null;
  stage?: string | null;
}

/** What the admin chose for the whole upload. */
export interface TaxonomyChoice {
  stageId?: string | null;
  sectionId?: string | null;
  topicId?: string | null;
}

const norm = (s?: string | null) => (s || '').toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
const PLACEHOLDERS = new Set(['', 'general', 'generalsection']);

function findSection(sections: TaxonomySectionNode[], hints: Array<string | null | undefined>): string | null {
  for (const hint of hints) {
    const wanted = norm(hint);
    if (PLACEHOLDERS.has(wanted)) continue;
    const exact = sections.filter((s) => norm(s.name) === wanted || norm(s.slug) === wanted);
    if (exact.length === 1) return exact[0].id;
    if (exact.length > 1) continue;
    const partial = sections.filter((s) => {
      const name = norm(s.name);
      return (wanted.length > 3 && name.includes(wanted)) || (name.length > 3 && wanted.includes(name));
    });
    if (partial.length === 1) return partial[0].id;
  }
  return null;
}

/**
 * Finds the subject and topic of a question from the names in the file. Anything that does
 * not clearly match stays null, so the admin is asked instead of the question landing in
 * the first subject or a "Miscellaneous" topic.
 */
export function matchTaxonomy(
  hints: TaxonomyHints,
  nodes: ExamTaxonomyNodes,
  choice: TaxonomyChoice = {}
): { sectionId: string | null; topicId: string | null } {
  const topicById = new Map(nodes.topics.map((t) => [t.id, t]));
  const stageId =
    choice.stageId || resolveStageIdFromText(nodes.stages, hints.stage) || resolveStageIdFromText(nodes.stages, hints.tier);
  const sections = stageId ? nodes.sections.filter((s) => !s.stage_id || s.stage_id === stageId) : nodes.sections;

  const ownTopic = hints.exam_topic_id ? topicById.get(hints.exam_topic_id) : undefined;
  const sectionId =
    choice.sectionId ||
    (hints.section_id && nodes.sections.some((s) => s.id === hints.section_id) ? hints.section_id : null) ||
    ownTopic?.section_id ||
    findSection(sections, [hints.section_name, hints.subject_slug]);

  if (choice.topicId && topicById.get(choice.topicId)?.section_id === sectionId) {
    return { sectionId, topicId: choice.topicId };
  }
  if (ownTopic && ownTopic.section_id === sectionId) return { sectionId, topicId: ownTopic.id };

  if (!norm(hints.topic_slug) && !norm(hints.subtopic)) return { sectionId, topicId: null };
  const scoped = new Set(sectionId ? [sectionId] : sections.map((s) => s.id));
  const scopedNodes: ExamTaxonomyNodes = {
    ...nodes,
    sections: nodes.sections.filter((s) => scoped.has(s.id)),
    topics: nodes.topics.filter((t) => scoped.has(t.section_id)),
  };
  // An exact name wins, unless several subjects have a topic of that name
  for (const name of [hints.subtopic, hints.topic_slug]) {
    const wanted = norm(name);
    if (!wanted) continue;
    const exact = scopedNodes.topics.filter((t) => norm(t.name) === wanted || norm(t.slug) === wanted);
    if (exact.length === 1) return { sectionId: exact[0].section_id, topicId: exact[0].id };
    if (exact.length > 1 && !sectionId) return { sectionId: null, topicId: null };
  }
  const resolved = resolveQuestionTaxonomyFromNodes({ topic: hints.topic_slug, subtopic: hints.subtopic }, scopedNodes);
  if (resolved.matchedBy !== 'topic' && resolved.matchedBy !== 'subtopic') return { sectionId, topicId: null };
  return { sectionId: sectionId || resolved.sectionId, topicId: resolved.examTopicId };
}
