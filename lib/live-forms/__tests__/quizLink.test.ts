import { test } from 'node:test';
import assert from 'node:assert/strict';
import { examChoices, normalizeQuiz, quizHref, type PracticeExam } from '../quizLink.ts';
import { normalizeLiveFormJson } from '../liveFormNormalizer.ts';
import { generateLiveFormTemplateJson } from '../templateGenerator.ts';

const EXAMS: PracticeExam[] = [
  { slug: 'neet', name: 'NEET UG 2026', questions: 0 },
  { slug: 'ssc', name: 'SSC', questions: 100 },
  { slug: 'upsc', name: 'UPSC', questions: null },
];

test('the card opens the chosen exam, else the one of the category, else the exam picker', () => {
  assert.equal(quizHref({ exam_slug: 'neet', target_url: '' }, 'SSC'), '/pyqs/practice?exam=neet');
  assert.equal(quizHref({ exam_slug: '', target_url: '' }, 'SSC'), '/pyqs/practice?exam=ssc');
  assert.equal(quizHref(null, 'State Government'), '/pyqs/practice');
  assert.equal(quizHref({ exam_slug: 'ssc', target_url: '/mock-tests' }, 'SSC'), '/mock-tests');
});

test('the dropdown lists every practice exam of the website', () => {
  const { options, problem } = examChoices(EXAMS, { exam_slug: '' }, 'SSC');
  assert.deepEqual(options, [
    { value: '', label: 'Same as category: SSC' },
    { value: 'neet', label: 'NEET UG 2026 (no questions yet)' },
    { value: 'ssc', label: 'SSC' },
    { value: 'upsc', label: 'UPSC' },
  ]);
  assert.equal(problem, null);
});

test('a category without a practice exam does not pretend to have one', () => {
  const { options, problem } = examChoices(EXAMS, { exam_slug: '' }, 'Railways');
  assert.equal(options[0].label, 'Student chooses the exam');
  assert.equal(problem, null);
});

test('an exam saved earlier that the website does not have stays visible with a warning', () => {
  const { options, problem } = examChoices(EXAMS, { exam_slug: 'railways' }, 'Railways');
  assert.deepEqual(options.at(-1), { value: 'railways', label: 'railways (not on the website)' });
  assert.match(problem!, /no practice exam called "railways"/);
});

test('an exam without published questions is pointed out, also when it comes from the category', () => {
  assert.match(examChoices(EXAMS, { exam_slug: 'neet' }, 'SSC').problem!, /no published practice questions/);
  assert.match(examChoices(EXAMS, { exam_slug: '' }, 'NEET').problem!, /no published practice questions/);
  assert.equal(examChoices(EXAMS, { exam_slug: 'upsc' }, 'SSC').problem, null);
});

test('a plain practice link from an older form does not hide the chosen exam', () => {
  assert.equal(quizHref({ exam_slug: 'ssc', target_url: '/pyqs/practice' }, 'SSC'), '/pyqs/practice?exam=ssc');
  assert.deepEqual(normalizeQuiz({ exam_slug: 'ssc', target_url: '/pyqs/practice' }), { exam_slug: 'ssc', target_url: '' });
  // The exam in the link is where students are sent today, so it stays the choice
  assert.deepEqual(normalizeQuiz({ exam_slug: 'ssc', target_url: '/pyqs/practice?exam=neet' }), { exam_slug: 'neet', target_url: '' });
});

test('a page that the admin chose on purpose is kept', () => {
  for (const target_url of ['/mock-tests', '/pyqs/practice?exam=ssc&topic=algebra', 'https://example.com/pyqs/practice']) {
    assert.equal(quizHref({ exam_slug: 'ssc', target_url }, 'SSC'), target_url);
    assert.deepEqual(normalizeQuiz({ exam_slug: 'ssc', target_url }), { exam_slug: 'ssc', target_url });
  }
});

test('a JSON file without an exam leaves the choice to the category', () => {
  const { quiz } = normalizeLiveFormJson({ schemaVersion: '1.0', form: { title: 'SSC CGL', category: 'SSC', quizConfig: { enabled: true } } } as any);
  assert.equal(quiz?.exam_slug, '');
  assert.equal(quizHref(quiz, 'SSC'), '/pyqs/practice?exam=ssc');
  assert.equal(quizHref(quiz, 'State Government'), '/pyqs/practice');
});

test('the exam in the JSON template ends up in the exam list, not as a separate page', () => {
  const { quiz } = normalizeLiveFormJson(generateLiveFormTemplateJson() as any);
  assert.deepEqual([normalizeQuiz(quiz!).exam_slug, normalizeQuiz(quiz!).target_url], ['railways', '']);
});
