import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidQuestionPrefix, parseQuestionCode, summarizeCodes } from '../questionCode.ts';
import { matchTaxonomy } from '../matchTaxonomy.ts';
import { buildTopicList, joinPages, parseAiJson, readPagesReply, readSuggestReply, type AiPages } from '../aiQuestions.ts';
import { questionsWithoutAnswer, withoutInventedAnswer } from '../../pyq/guessedAnswer.ts';

test('question numbers are read however they are typed', () => {
  assert.equal(parseQuestionCode('ap 11')?.code, 'AP11');
  assert.equal(parseQuestionCode('AP-011')?.code, 'AP11');
  assert.equal(parseQuestionCode('a8')?.code, 'A008');
  assert.equal(parseQuestionCode('A1847')?.code, 'A1847');
  assert.equal(parseQuestionCode('what is dna 2'), null);
  assert.equal(isValidQuestionPrefix('AP'), true);
  assert.equal(isValidQuestionPrefix('A'), false);
  assert.equal(isValidQuestionPrefix('A1'), false);
});

test('a list of numbers is shortened to ranges', () => {
  assert.equal(summarizeCodes(['AP3', 'AP1', 'AC7', 'AP2', 'AP9', 'AP10']), 'AC7, AP1–AP3, AP9–AP10');
  assert.equal(summarizeCodes([]), '');
});

const section = (id: string, name: string, stage_id: string | null = null) => ({ id, exam_id: 'e', stage_id, name, slug: name.toLowerCase().replace(/\W+/g, '-') });
const topic = (id: string, section_id: string, name: string, parent_topic_id: string | null = null) => ({ id, section_id, parent_topic_id, name, slug: name.toLowerCase().replace(/\W+/g, '-') });
const neet = {
  examId: 'e',
  stages: [],
  sections: [section('phy', 'Physics'), section('chem', 'Chemistry'), section('bio', 'Biology')],
  topics: [topic('opt', 'phy', 'Optics'), topic('lens', 'phy', 'Lenses', 'opt'), topic('intro-p', 'phy', 'Introduction'), topic('intro-b', 'bio', 'Introduction'), topic('gen', 'bio', 'Genetics')],
};

test('subject and topic are found by name', () => {
  assert.deepEqual(matchTaxonomy({ subject_slug: 'physics', topic_slug: 'Optics' }, neet), { sectionId: 'phy', topicId: 'opt' });
  assert.deepEqual(matchTaxonomy({ topic_slug: 'Optics', subtopic: 'Lenses' }, neet), { sectionId: 'phy', topicId: 'lens' });
  assert.deepEqual(matchTaxonomy({ topic_slug: 'genetics' }, neet), { sectionId: 'bio', topicId: 'gen' });
});

test('a question that does not clearly fit is left for the admin', () => {
  assert.deepEqual(matchTaxonomy({ section_name: 'General Section' }, neet), { sectionId: null, topicId: null });
  assert.deepEqual(matchTaxonomy({ subject_slug: 'Astrology', topic_slug: 'Horoscopes' }, neet), { sectionId: null, topicId: null });
  assert.deepEqual(matchTaxonomy({ topic_slug: 'Introduction' }, neet), { sectionId: null, topicId: null });
  assert.deepEqual(matchTaxonomy({ subject_slug: 'Biology', topic_slug: 'Introduction' }, neet), { sectionId: 'bio', topicId: 'intro-b' });
});

test('the subject and topic chosen for the upload win', () => {
  assert.deepEqual(matchTaxonomy({ subject_slug: 'Biology' }, neet, { sectionId: 'phy', topicId: 'opt' }), { sectionId: 'phy', topicId: 'opt' });
});

test('a subject that exists in two stages needs the stage', () => {
  const ssc = {
    examId: 'e',
    stages: [{ id: 't1', exam_id: 'e', name: 'Tier 1', code: 'TIER_1' }, { id: 't2', exam_id: 'e', name: 'Tier 2', code: 'TIER_2' }],
    sections: [section('ga1', 'General Awareness', 't1'), section('ga2', 'General Awareness', 't2')],
    topics: [],
  };
  assert.equal(matchTaxonomy({ section_name: 'General Awareness' }, ssc).sectionId, null);
  assert.equal(matchTaxonomy({ section_name: 'General Awareness' }, ssc, { stageId: 't2' }).sectionId, 'ga2');
});

test('LaTeX in an AI reply survives, escaped or not', () => {
  const parsed = parseAiJson('```json\n{"a":"$\\frac{1}{2}\\times\\theta$","b":"$\\\\frac{1}{2}$","c":"x\\ny \\"q\\"","d":"\\alpha","e":"\\ni) one"}\n```');
  assert.equal(parsed.a, '$\\frac{1}{2}\\times\\theta$');
  assert.equal(parsed.b, '$\\frac{1}{2}$');
  assert.equal(parsed.c, 'x\ny "q"');
  assert.equal(parsed.d, '\\alpha');
  assert.equal(parsed.e, '\ni) one');
});

const topics = buildTopicList(neet as any);
const ref = (name: string) => topics.text.split('\n').find((l) => l.endsWith(` ${name}`))!.trim().split(' ')[0];
const page = (questions: any[], answer_key: any[] = []): AiPages => readPagesReply({ questions, answer_key }, topics);
const q = (n: number | null, text: string, extra = {}) => ({ question_number: n, question_text: text, options: { A: '1', B: '2', C: '3', D: '4' }, correct_option: '', ...extra });

test('the AI can only choose subjects and topics that exist, and never fills in an answer it did not find', () => {
  const [a, b] = page([
    q(1, 'First question', { topic: ref('Lenses'), subject: 'S2', correct_option: '(3)', difficulty: 'Hard' }),
    q(2, 'Second question', { topic: 'T99', subject: 'S3', correct_option: 'probably B', difficulty: 'tough' }),
  ]).questions;
  assert.deepEqual([a.section_id, a.exam_topic_id, a.correct_option, a.difficulty], ['phy', 'lens', 'C', 'hard']);
  assert.deepEqual([b.section_id, b.exam_topic_id, b.correct_option, b.difficulty], ['bio', null, '', null]);
  assert.deepEqual(readSuggestReply({ questions: [{ n: 4, topic: ref('Genetics'), difficulty: 'easy' }] }, topics), [
    { n: 4, section_id: 'bio', exam_topic_id: 'gen', difficulty: 'easy' },
  ]);
});

test('page groups are joined: shared questions once, cut questions completed, answer key applied', () => {
  const joined = joinPages([
    page([q(1, 'What is light made of?'), q(2, 'A lens has a focal length', { is_cut_off: true, options: { A: '1' } })]),
    page([q(2, 'A lens has a focal length of 10 cm. Find its power.'), q(3, 'What is DNA?')], [{ number: 1, answer: '2' }, { number: 2, answer: 'D' }]),
  ]);
  assert.deepEqual(joined.map((x) => [x.question_number, x.correct_option, x.options.D]), [[1, 'B', '4'], [2, 'D', '4'], [3, '', '4']]);
  assert.match(joined[1].question_text, /Find its power/);
});

test('an answer that is not certain stays empty', () => {
  // Numbering starts again in the second section, so the key could mean either question
  const restarted = joinPages([page([q(1, 'Physics question one here')]), page([q(1, 'Chemistry question one here')], [{ number: 1, answer: 'A' }])]);
  assert.deepEqual(restarted.map((x) => x.correct_option), ['', '']);
  // The key and the question disagree
  const conflict = joinPages([page([q(5, 'Some question', { correct_option: 'A' })], [{ number: 5, answer: 'B' }])]);
  assert.equal(conflict[0].correct_option, '');
});

test('answers the old PDF import made up are removed and cannot be published', () => {
  const invented = { question_number: 7, correct_option: 'A' as const, explanation: "Official SSC CGL answer key: Option (A). Refer to standard reference material for topic 'X'." };
  const real = { question_number: 8, correct_option: 'B' as const, explanation: 'Because.' };
  assert.equal(withoutInventedAnswer(invented).correct_option, '');
  assert.equal(withoutInventedAnswer(real), real);
  assert.deepEqual(questionsWithoutAnswer([invented, real, { ...real, question_number: 9, correct_option: '' as const }]), [7, 9]);
});
