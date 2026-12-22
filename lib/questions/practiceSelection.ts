/** Pure helpers behind topic and section links. */

export interface PracticeTopicNode {
  id: string;
  name: string;
  slug: string;
  section_id: string;
  parent_topic_id?: string | null;
}

const key = (s: string) => s.toLowerCase().normalize('NFC').replace(/&/g, 'and').replace(/[^\p{L}\p{M}\p{N}]/gu, '');

/**
 * Finds the topic a link refers to. Links carry an id, a slug or a plain name. When the
 * same topic exists in several sections, the preferred section wins.
 */
export function findLinkedTopic<T extends PracticeTopicNode>(
  topics: T[],
  value: string | null | undefined,
  preferredSectionId?: string | null
): T | null {
  const wanted = (value || '').trim();
  if (!wanted) return null;
  const pick = (matches: T[]) =>
    matches.find((t) => t.section_id === preferredSectionId) ||
    matches.find((t) => !t.parent_topic_id) ||
    matches[0] ||
    null;

  return (
    pick(topics.filter((t) => t.id === wanted)) ||
    pick(topics.filter((t) => t.slug === wanted)) ||
    (key(wanted) ? pick(topics.filter((t) => key(t.name) === key(wanted) || key(t.slug) === key(wanted))) : null)
  );
}

/** Finds the section a link refers to by id, slug or name (or an unambiguous part of a name). */
export function findLinkedSection<T extends { id: string; name: string; slug: string }>(
  sections: T[],
  value: string | null | undefined
): T | null {
  const wanted = (value || '').trim();
  if (!wanted) return null;
  const exact =
    sections.find((s) => s.id === wanted) ||
    sections.find((s) => s.slug === wanted) ||
    sections.find((s) => key(s.name) === key(wanted) || key(s.slug) === key(wanted));
  if (exact || key(wanted).length < 4) return exact || null;
  const partial = sections.filter((s) => key(s.name).includes(key(wanted)) || key(wanted).includes(key(s.name)));
  return partial.length === 1 ? partial[0] : null;
}
