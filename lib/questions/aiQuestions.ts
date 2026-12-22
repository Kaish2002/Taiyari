import type { ExamTaxonomyNodes } from '../pyq/taxonomyResolver.ts';
import { normalizeQuestionText } from './questionText.ts';

/** Prompts for the AI question reader, and the checks on what it sends back. */

export type AnswerKey = 'A' | 'B' | 'C' | 'D';

export interface AiQuestion {
  question_number: number | null;
  question_text: string;
  question_text_hi: string | null;
  options: Record<AnswerKey, string>;
  options_hi: Partial<Record<AnswerKey, string>>;
  /** Empty when the pages do not print the answer. Never guessed. */
  correct_option: AnswerKey | '';
  explanation: string;
  explanation_hi: string | null;
  difficulty: 'easy' | 'medium' | 'hard' | null;
  section_id: string | null;
  exam_topic_id: string | null;
  has_figure: boolean;
  /** The page break cut the question off. */
  is_cut_off: boolean;
}

export interface AiPages {
  questions: AiQuestion[];
  /** Answers printed as a separate key on these pages. */
  answer_key: Array<{ number: number; answer: AnswerKey }>;
}

export interface AiSuggestion {
  n: number;
  section_id: string | null;
  exam_topic_id: string | null;
  difficulty: 'easy' | 'medium' | 'hard' | null;
}

export interface TopicList {
  text: string;
  byRef: Map<string, { section_id: string; exam_topic_id: string | null }>;
}

/** The exam's subjects and topics with short references the AI must choose from. */
export function buildTopicList(nodes: ExamTaxonomyNodes, stageId?: string | null, sectionId?: string | null): TopicList {
  const byRef: TopicList['byRef'] = new Map();
  const lines: string[] = [];
  const sections = nodes.sections.filter(
    (s) => (!sectionId || s.id === sectionId) && (!stageId || !s.stage_id || s.stage_id === stageId)
  );
  let topicNumber = 0;
  sections.forEach((section, index) => {
    const stage = nodes.stages.find((s) => s.id === section.stage_id);
    const ref = `S${index + 1}`;
    byRef.set(ref, { section_id: section.id, exam_topic_id: null });
    lines.push(`${ref} = ${section.name}${stage ? ` (${stage.name})` : ''}`);
    const topics = nodes.topics.filter((t) => t.section_id === section.id);
    for (const topic of topics) {
      const parent = topics.find((t) => t.id === topic.parent_topic_id);
      const topicRef = `T${++topicNumber}`;
      byRef.set(topicRef, { section_id: section.id, exam_topic_id: topic.id });
      lines.push(`  ${topicRef} = ${parent ? `${parent.name} > ` : ''}${topic.name}`);
    }
  });
  return { text: lines.join('\n'), byRef };
}

const TOPIC_RULES = `- "subject": the S reference from the list, or "" when you are not sure.
- "topic": the most specific T reference from the list, or "" when none clearly fits. Never invent a reference.
- "difficulty": "easy", "medium" or "hard" for a typical candidate of this exam.`;

export function buildReadPrompt(examName: string, topics: TopicList): string {
  return `These are pages of a question paper${examName ? ` for ${examName}` : ''}. Copy out every multiple-choice question on them.

Return JSON:
{"questions":[{"question_number":1,"question_text":"","question_text_hi":"","options":{"A":"","B":"","C":"","D":""},"options_hi":{"A":"","B":"","C":"","D":""},"correct_option":"","explanation":"","explanation_hi":"","subject":"S1","topic":"T1","difficulty":"medium","has_figure":false,"is_cut_off":false}],"answer_key":[{"number":1,"answer":"A"}]}

Rules:
- Copy the text exactly. Do not reword, correct, shorten or translate it. Leave out page headers, footers, watermarks and web addresses.
- English text goes in question_text, options and explanation; Hindi text in the _hi fields. If the paper has only one language and it is Hindi, put it in question_text and options.
- Write maths as LaTeX between $ signs.
- Options printed as 1-4, (a)-(d) or similar become A-D in the same order.
- "correct_option": only the answer that is PRINTED on these pages for that question (marked, ticked or written beside it). Otherwise "". Do NOT solve the question and do NOT guess.
- "answer_key": every entry of an answer key table printed on these pages, with 1-4 written as A-D. Otherwise [].
- "explanation": only a solution printed on these pages. Otherwise "". Do not write one yourself.
- "has_figure": true when the question or an option needs a diagram, graph or picture.
- "is_cut_off": true when the start or end of the question is missing because it is on another page. Copy the part you can see.
${TOPIC_RULES}

Subjects and topics:
${topics.text || '(none given: use "")'}`;
}

export function buildSuggestPrompt(
  examName: string,
  topics: TopicList,
  questions: Array<{ n: number; text: string; options: string[] }>
): string {
  return `Sort these multiple-choice questions${examName ? ` for ${examName}` : ''} into the subjects and topics below.

Return JSON: {"questions":[{"n":1,"subject":"S1","topic":"T1","difficulty":"medium"}]} with one entry for every question, keeping its n.

Rules:
${TOPIC_RULES}

Subjects and topics:
${topics.text || '(none given: use "")'}

Questions:
${questions.map((q) => JSON.stringify(q)).join('\n')}`;
}

// LaTeX commands whose first letter is also a JSON escape: "\times" must not become a tab.
const LATEX_WORDS =
  'bar|beta|begin|bf|big|binom|bmod|bot|boldsymbol|boxed|bullet|frac|forall|flat|nabla|neq|neg|nexists|not|notin|nu|rangle|rceil|rfloor|rho|right|rightarrow|rightleftharpoons|rm|tan|tanh|tau|tbinom|text|textbf|textit|tfrac|therefore|theta|tilde|times|to|top|triangle|underline|underbrace|unit|uparrow|upsilon';
const SINGLE_BACKSLASH = new RegExp(`(\\\\\\\\)|\\\\(?=(?:${LATEX_WORDS})(?![a-z]))|\\\\(?!["\\\\/bfnrtu])|\\\\(?=u(?![0-9a-fA-F]{4}))`, 'g');

/** Parses the AI's JSON, keeping LaTeX that was not escaped properly. Throws on anything else. */
export function parseAiJson(text: string): any {
  const body = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(body.replace(SINGLE_BACKSLASH, (match, escaped) => (escaped ? match : '\\\\')));
}

const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');

export function readAnswer(value: unknown): AnswerKey | '' {
  const v = str(value).toUpperCase().replace(/^OPTION\s+/, '').replace(/[().\s]/g, '');
  if (/^[A-D]$/.test(v)) return v as AnswerKey;
  if (/^[1-4]$/.test(v)) return 'ABCD'[Number(v) - 1] as AnswerKey;
  return '';
}

const readDifficulty = (v: unknown) =>
  (['easy', 'medium', 'hard'].includes(str(v).toLowerCase()) ? str(v).toLowerCase() : null) as AiQuestion['difficulty'];

function readPlace(raw: any, topics: TopicList) {
  const topic = topics.byRef.get(str(raw?.topic).toUpperCase());
  if (topic?.exam_topic_id) return topic;
  const subject = topics.byRef.get(str(raw?.subject).toUpperCase());
  return { section_id: subject?.section_id || null, exam_topic_id: null };
}

export function readPagesReply(reply: any, topics: TopicList): AiPages {
  const list: any[] = Array.isArray(reply?.questions) ? reply.questions : [];
  const options = (raw: any) =>
    ({ A: str(raw?.A), B: str(raw?.B), C: str(raw?.C), D: str(raw?.D) }) as Record<AnswerKey, string>;
  return {
    questions: list
      .filter((q) => str(q?.question_text) || str(q?.question_text_hi))
      .map((q) => ({
        question_number: Number.isInteger(Number(q.question_number)) && Number(q.question_number) > 0 ? Number(q.question_number) : null,
        question_text: str(q.question_text) || str(q.question_text_hi),
        question_text_hi: str(q.question_text_hi) || null,
        options: options(q.options),
        options_hi: options(q.options_hi),
        correct_option: readAnswer(q.correct_option),
        explanation: str(q.explanation),
        explanation_hi: str(q.explanation_hi) || null,
        difficulty: readDifficulty(q.difficulty),
        ...readPlace(q, topics),
        has_figure: q.has_figure === true,
        is_cut_off: q.is_cut_off === true,
      })),
    answer_key: (Array.isArray(reply?.answer_key) ? reply.answer_key : []).flatMap((entry: any) => {
      const number = Number(entry?.number);
      const answer = readAnswer(entry?.answer);
      return Number.isInteger(number) && number > 0 && answer ? [{ number, answer }] : [];
    }),
  };
}

export function readSuggestReply(reply: any, topics: TopicList): AiSuggestion[] {
  const list: any[] = Array.isArray(reply?.questions) ? reply.questions : [];
  return list.flatMap((q) =>
    Number.isInteger(Number(q?.n)) ? [{ n: Number(q.n), ...readPlace(q, topics), difficulty: readDifficulty(q.difficulty) }] : []
  );
}

const filled = (q: AiQuestion) => Object.values(q.options).filter(Boolean).length;

/** True when both are the same printed question, read once from each of two overlapping page groups. */
function isSameQuestion(a: AiQuestion, b: AiQuestion): boolean {
  const [x, y] = [normalizeQuestionText(a.question_text), normalizeQuestionText(b.question_text)];
  if (a.question_number !== b.question_number && a.question_number && b.question_number) return false;
  if (x === y) return true;
  if (a.question_number !== b.question_number) return false;
  if (a.is_cut_off || b.is_cut_off) return true;
  const [short, long] = x.length < y.length ? [x, y] : [y, x];
  return short.length >= 20 && long.startsWith(short.slice(0, Math.max(20, Math.floor(short.length * 0.6))));
}

/**
 * Joins the page groups of one PDF. Neighbouring groups share a page, so a question on it
 * is read twice and the complete copy is kept. A separate answer key is applied only where
 * the question number is unambiguous: papers that restart at 1 in every section, or
 * answers that disagree, are left blank for the admin.
 */
export function joinPages(groups: AiPages[]): AiQuestion[] {
  const questions: AiQuestion[] = [];
  let previous: number[] = [];
  for (const group of groups) {
    const current: number[] = [];
    for (const q of group.questions) {
      const twin = previous.find((i) => isSameQuestion(questions[i], q));
      if (twin === undefined) {
        current.push(questions.push({ ...q }) - 1);
        continue;
      }
      current.push(twin);
      const old = questions[twin];
      const better =
        old.is_cut_off !== q.is_cut_off
          ? !q.is_cut_off
          : filled(q) > filled(old) || (filled(q) === filled(old) && q.question_text.length > old.question_text.length);
      const [keep, other] = better ? [q, old] : [old, q];
      const conflict = keep.correct_option && other.correct_option && keep.correct_option !== other.correct_option;
      questions[twin] = {
        ...keep,
        correct_option: conflict ? '' : keep.correct_option || other.correct_option,
        explanation: keep.explanation || other.explanation,
        explanation_hi: keep.explanation_hi || other.explanation_hi,
        section_id: keep.section_id || other.section_id,
        exam_topic_id: keep.section_id ? keep.exam_topic_id : other.exam_topic_id,
        difficulty: keep.difficulty || other.difficulty,
        has_figure: keep.has_figure || other.has_figure,
      };
    }
    previous = current;
  }

  const answers = new Map<number, Set<AnswerKey>>();
  for (const { number, answer } of groups.flatMap((g) => g.answer_key)) {
    answers.set(number, (answers.get(number) || new Set<AnswerKey>()).add(answer));
  }
  const timesUsed = new Map<number, number>();
  for (const { question_number: n } of questions) if (n) timesUsed.set(n, (timesUsed.get(n) || 0) + 1);
  return questions.map((q) => {
    const key = q.question_number ? answers.get(q.question_number) : undefined;
    if (!key || timesUsed.get(q.question_number!) !== 1) return q;
    const [answer] = key;
    if (key.size > 1 || (q.correct_option && q.correct_option !== answer)) return { ...q, correct_option: '' };
    return { ...q, correct_option: answer };
  });
}
