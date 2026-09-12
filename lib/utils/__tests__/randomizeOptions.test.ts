import test from 'node:test';
import assert from 'node:assert/strict';
// @ts-ignore - TS5097 suppressed for node native test runner
import { shuffleOptions, randomizeQuestionOptions, randomizeQuestionsOptions, hashString, createPRNG } from '../randomizeOptions.ts';
import type { Question, QuestionOption } from '../../types';

const SAMPLE_QUESTION: Question & { options: QuestionOption[] } = {
  id: '7b59e356-9d62-4ef8-a4ec-86f7ec6ad781',
  question_text: 'What is the SI unit of force?',
  question_text_hi: 'बल का SI मात्रक क्या है?',
  explanation: 'The SI unit of force is Newton (N), named after Isaac Newton.',
  explanation_hi: 'बल का SI मात्रक न्यूटन (N) है, जिसका नाम आइजैक न्यूटन के नाम पर रखा गया है।',
  correct_option: 'A',
  marks: 2,
  negative_marks: 0.5,
  options: [
    {
      id: 'opt-1',
      option_key: 'A',
      option_text: 'Newton',
      option_text_hi: 'न्यूटन',
    },
    {
      id: 'opt-2',
      option_key: 'B',
      option_text: 'Joule',
      option_text_hi: 'जूल',
    },
    {
      id: 'opt-3',
      option_key: 'C',
      option_text: 'Pascal',
      option_text_hi: 'पास्कल',
    },
    {
      id: 'opt-4',
      option_key: 'D',
      option_text: 'Watt',
      option_text_hi: 'वाट',
    },
  ],
};

test('1. All four options remain present with genuine permutation (no duplicate, no omission)', () => {
  const seeds = ['attempt-1', 'attempt-2', 'test-seed-xyz', 'uuid-123456'];
  for (const seed of seeds) {
    const randomized = randomizeQuestionOptions(SAMPLE_QUESTION, seed);
    assert.equal(randomized.options.length, 4, 'Must have exactly 4 options');

    const canonicalKeys = randomized.options.map((o) => o.canonical_key).sort();
    assert.deepEqual(canonicalKeys, ['A', 'B', 'C', 'D'], 'All canonical keys A, B, C, D must be present without duplicates');

    const displayLabels = randomized.options.map((o) => o.display_label);
    assert.deepEqual(displayLabels, ['A', 'B', 'C', 'D'], 'Display labels must be A, B, C, D corresponding to shuffled 0..3 indices');

    const optionTexts = randomized.options.map((o) => o.option_text).sort();
    assert.deepEqual(optionTexts, ['Joule', 'Newton', 'Pascal', 'Watt'], 'All original English option texts must be present');
  }
});

test('2. Same attempt/seed keeps the exact same option order across repeated calls and navigation', () => {
  const attemptSeed = 'attempt-session-fixed-123';
  const firstRender = randomizeQuestionOptions(SAMPLE_QUESTION, attemptSeed);
  const secondRender = randomizeQuestionOptions(SAMPLE_QUESTION, attemptSeed);
  const thirdRender = randomizeQuestionOptions(SAMPLE_QUESTION, attemptSeed);

  assert.deepEqual(
    firstRender.options.map((o) => o.canonical_key),
    secondRender.options.map((o) => o.canonical_key),
    'Order must be identical between 1st and 2nd render'
  );
  assert.deepEqual(
    secondRender.options.map((o) => o.canonical_key),
    thirdRender.options.map((o) => o.canonical_key),
    'Order must be identical between 2nd and 3rd render'
  );
});

test('3. Separate attempts receive different option orders', () => {
  const permutations = new Set<string>();
  for (let i = 0; i < 50; i++) {
    const randomized = randomizeQuestionOptions(SAMPLE_QUESTION, `attempt-unique-${i}`);
    const keyOrder = randomized.options.map((o) => o.canonical_key).join('');
    permutations.add(keyOrder);
  }
  assert.ok(permutations.size > 1, `Must generate multiple distinct permutations across attempts (found ${permutations.size})`);
});

test('4. Correct option originally A is displayed in different positions across different seeds', () => {
  const positionsForA = new Set<number>();
  for (let i = 0; i < 50; i++) {
    const randomized = randomizeQuestionOptions(SAMPLE_QUESTION, `seed-test-a-${i}`);
    const idxOfA = randomized.options.findIndex((o) => o.canonical_key === 'A');
    positionsForA.add(idxOfA);
  }
  assert.ok(positionsForA.size >= 3, `Option A should appear across multiple positions, found in ${positionsForA.size} positions`);
});

test('5. Correct option originally B/C/D is displayed in different positions', () => {
  const questionWithCorrectC: Question & { options: QuestionOption[] } = {
    ...SAMPLE_QUESTION,
    correct_option: 'C',
  };

  const positionsForC = new Set<number>();
  for (let i = 0; i < 50; i++) {
    const randomized = randomizeQuestionOptions(questionWithCorrectC, `seed-test-c-${i}`);
    const idxOfC = randomized.options.findIndex((o) => o.canonical_key === 'C');
    positionsForC.add(idxOfC);
  }
  assert.ok(positionsForC.size >= 3, `Option C should appear across multiple positions, found in ${positionsForC.size} positions`);
});

test('6. Correct answer remains logically correct after permutation', () => {
  const attemptSeed = 'attempt-evaluation-test-789';
  const randomized = randomizeQuestionOptions(SAMPLE_QUESTION, attemptSeed);

  const correctOptionObject = randomized.options.find((o) => o.canonical_key === SAMPLE_QUESTION.correct_option);
  assert.ok(correctOptionObject, 'Correct option object must exist in shuffled options');
  assert.equal(correctOptionObject.option_text, 'Newton', 'Correct option text must remain Newton');
  assert.equal(correctOptionObject.option_text_hi, 'न्यूटन', 'Correct Hindi text must remain न्यूटन');
});

test('7. Server-side grading simulation remains accurate using canonical option identity', () => {
  const mockTestAttemptSeed = 'mock-attempt-grading-uuid-001';
  const randomizedQ = randomizeQuestionOptions(SAMPLE_QUESTION, mockTestAttemptSeed);

  // Student selects the Newton option
  const newtonOption = randomizedQ.options.find((o) => o.option_text === 'Newton')!;
  const clientSelectedOption = newtonOption.canonical_key;

  // Server compares clientSelectedOption to DB correct_option
  const isServerGradedCorrect = clientSelectedOption === SAMPLE_QUESTION.correct_option;
  assert.equal(isServerGradedCorrect, true, 'Server grading must grade correct option as true');

  // If student chooses "Pascal" (canonical 'C')
  const pascalOption = randomizedQ.options.find((o) => o.option_text === 'Pascal')!;
  const wrongSelection = pascalOption.canonical_key;
  const isWrongServerGraded = wrongSelection === SAMPLE_QUESTION.correct_option;
  assert.equal(isWrongServerGraded, false, 'Server grading must grade incorrect option as false');
});

test('8. Practice question answer logging remains accurate', () => {
  const drillSessionSeed = 'drill-session-practice-002';
  const randomizedQ = randomizeQuestionOptions(SAMPLE_QUESTION, drillSessionSeed);

  // Student selects 2nd displayed option on screen (display_label 'B')
  const secondDisplayed = randomizedQ.options[1];
  
  const loggedAnswer = {
    question_id: SAMPLE_QUESTION.id,
    selected_option: secondDisplayed.canonical_key,
    is_correct: secondDisplayed.canonical_key === SAMPLE_QUESTION.correct_option,
  };

  if (secondDisplayed.option_text === 'Newton') {
    assert.equal(loggedAnswer.selected_option, 'A');
    assert.equal(loggedAnswer.is_correct, true);
  } else {
    assert.notEqual(loggedAnswer.selected_option, 'A');
    assert.equal(loggedAnswer.is_correct, false);
  }
});

test('9. Bilingual English/Hindi options maintain 100% paired integrity after shuffling', () => {
  for (let i = 0; i < 20; i++) {
    const randomized = randomizeQuestionOptions(SAMPLE_QUESTION, `seed-bilingual-${i}`);
    for (const opt of randomized.options) {
      if (opt.canonical_key === 'A') {
        assert.equal(opt.option_text, 'Newton');
        assert.equal(opt.option_text_hi, 'न्यूटन');
      } else if (opt.canonical_key === 'B') {
        assert.equal(opt.option_text, 'Joule');
        assert.equal(opt.option_text_hi, 'जूल');
      } else if (opt.canonical_key === 'C') {
        assert.equal(opt.option_text, 'Pascal');
        assert.equal(opt.option_text_hi, 'पास्कल');
      } else if (opt.canonical_key === 'D') {
        assert.equal(opt.option_text, 'Watt');
        assert.equal(opt.option_text_hi, 'वाट');
      }
    }
  }
});
