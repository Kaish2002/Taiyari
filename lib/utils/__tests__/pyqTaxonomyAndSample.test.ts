// @ts-nocheck - Native Node test runner
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SAMPLE_PYQ_PAPER_OBJECT,
  buildStandaloneSampleJsonObject,
  SAMPLE_PYQ_PLACEHOLDER,
} from '../../pyq/sampleSchema.ts';
import {
  validateStructuredPyqImport,
  parseCsvQuestions,
} from '../../pyq/structuredImportValidator.ts';
import {
  resolveQuestionTaxonomyFromNodes,
  resolveStageIdFromText,
} from '../../pyq/taxonomyResolver.ts';

const MOCK_EXAM_NODES = {
  examId: '22222222-2222-2222-2222-222222222201',
  stages: [
    {
      id: 'stage-tier-1',
      exam_id: '22222222-2222-2222-2222-222222222201',
      name: 'Tier 1 Examination',
      code: 'TIER_1',
      display_order: 1,
    },
    {
      id: 'stage-tier-2',
      exam_id: '22222222-2222-2222-2222-222222222201',
      name: 'Tier 2 Examination',
      code: 'TIER_2',
      display_order: 2,
    },
  ],
  sections: [
    {
      id: 'sec-qa',
      exam_id: '22222222-2222-2222-2222-222222222201',
      stage_id: 'stage-tier-1',
      name: 'Quantitative Aptitude',
      slug: 'quantitative-aptitude',
      display_order: 1,
    },
    {
      id: 'sec-ga',
      exam_id: '22222222-2222-2222-2222-222222222201',
      stage_id: 'stage-tier-1',
      name: 'General Awareness',
      slug: 'general-awareness',
      display_order: 2,
    },
    {
      id: 'sec-eng',
      exam_id: '22222222-2222-2222-2222-222222222201',
      stage_id: 'stage-tier-1',
      name: 'English Comprehension',
      slug: 'english-comprehension',
      display_order: 3,
    },
  ],
  topics: [
    {
      id: 'top-arith',
      section_id: 'sec-qa',
      parent_topic_id: null,
      name: 'Arithmetic',
      slug: 'arithmetic',
      display_order: 1,
    },
    {
      id: 'sub-simplification',
      section_id: 'sec-qa',
      parent_topic_id: 'top-arith',
      name: 'Number Systems & Simplification',
      slug: 'number-systems-simplification',
      display_order: 1,
    },
    {
      id: 'top-qa-misc',
      section_id: 'sec-qa',
      parent_topic_id: null,
      name: 'Miscellaneous',
      slug: 'miscellaneous',
      display_order: 99,
    },
    {
      id: 'top-polity',
      section_id: 'sec-ga',
      parent_topic_id: null,
      name: 'Indian Polity & Governance',
      slug: 'indian-polity-governance',
      display_order: 1,
    },
    {
      id: 'sub-preamble',
      section_id: 'sec-ga',
      parent_topic_id: 'top-polity',
      name: 'Constitutional Framework & Preamble',
      slug: 'constitutional-framework-preamble',
      display_order: 1,
    },
    {
      id: 'top-vocab',
      section_id: 'sec-eng',
      parent_topic_id: null,
      name: 'Vocabulary',
      slug: 'vocabulary',
      display_order: 1,
    },
    {
      id: 'sub-synonym',
      section_id: 'sec-eng',
      parent_topic_id: 'top-vocab',
      name: 'Synonyms & Antonyms',
      slug: 'synonyms-antonyms',
      display_order: 1,
    },
  ],
};

test('Sample PYQ Schema includes 4-level taxonomy and validates cleanly as standalone JSON', () => {
  assert.equal(SAMPLE_PYQ_PAPER_OBJECT.paper.exam, 'SSC');
  assert.equal(SAMPLE_PYQ_PAPER_OBJECT.paper.stage, 'Tier 1 Examination');
  assert.equal(SAMPLE_PYQ_PAPER_OBJECT.paper.tier, 'Tier 1');
  assert.ok(SAMPLE_PYQ_PAPER_OBJECT.questions.length >= 2);
  assert.ok(SAMPLE_PYQ_PLACEHOLDER.includes('"tier"'));
  assert.ok(SAMPLE_PYQ_PLACEHOLDER.includes('"subtopic"'));

  const standalone = buildStandaloneSampleJsonObject();
  const result = validateStructuredPyqImport(standalone);

  assert.deepEqual(result.summary.errors, []);
  assert.equal(result.paperMetadata?.stage, 'Tier 1 Examination');
  assert.equal(result.paperMetadata?.tier, 'Tier 1');
  assert.equal(result.questions.length, SAMPLE_PYQ_PAPER_OBJECT.questions.length);
  assert.equal(result.questions[0].section, 'General Awareness');
  assert.equal(result.questions[0].topic, 'Indian Polity & Governance');
  assert.equal(result.questions[0].subtopic, 'Constitutional Framework & Preamble');
  assert.equal(result.questions[0].tier, 'Tier 1');
  assert.equal(result.questions[0].stage, 'Tier 1 Examination');
});

test('Structured PYQ validator extracts tier, stage, section, topic, and subtopic aliases from JSON & CSV', () => {
  const payload = {
    paper: {
      exam: 'SSC',
      stage: 'Tier 1 Examination',
      year: 2026,
      shift: 'Shift 3',
    },
    questions: [
      {
        question_number: 1,
        tier: 'Tier 1',
        section_name: 'Quantitative Aptitude',
        chapter: 'Arithmetic',
        sub_topic: 'Number Systems & Simplification',
        question_text: 'Simplify $12 + 18$.',
        options: { A: '28', B: '30', C: '32', D: '34' },
        correct_answer: 'B',
        explanation: '12 + 18 = 30.',
      },
    ],
  };

  const jsonRes = validateStructuredPyqImport(payload);
  assert.deepEqual(jsonRes.summary.errors, []);
  assert.equal(jsonRes.paperMetadata?.tier, 'Tier 1 Examination');
  assert.equal(jsonRes.questions[0].section, 'Quantitative Aptitude');
  assert.equal(jsonRes.questions[0].topic, 'Arithmetic');
  assert.equal(jsonRes.questions[0].subtopic, 'Number Systems & Simplification');
  assert.equal(jsonRes.questions[0].tier, 'Tier 1');

  const csvInput = [
    'question_number,tier,section,topic,subtopic,question_text,option_a,option_b,option_c,option_d,correct_answer,explanation',
    '1,Tier 1,General Awareness,Indian Polity & Governance,Constitutional Framework & Preamble,"Who chaired the Drafting Committee?","Gandhi","Dr. B. R. Ambedkar","Nehru","Patel",B,"Chaired by Ambedkar."',
  ].join('\n');

  const rawCsv = parseCsvQuestions(csvInput);
  assert.equal(rawCsv.length, 1);
  assert.equal(rawCsv[0].tier, 'Tier 1');
  assert.equal(rawCsv[0].section, 'General Awareness');
  assert.equal(rawCsv[0].subtopic, 'Constitutional Framework & Preamble');
});

test('Taxonomy resolver resolves stage, section, L3 topic, L4 subtopic, synonyms, and Miscellaneous fallback', () => {
  const stageId = resolveStageIdFromText(MOCK_EXAM_NODES.stages, 'Tier 1');
  assert.equal(stageId, 'stage-tier-1');

  const subtopicMatch = resolveQuestionTaxonomyFromNodes(
    {
      tier: 'Tier 1',
      section: 'General Awareness',
      topic: 'Indian Polity & Governance',
      subtopic: 'Constitutional Framework & Preamble',
    },
    MOCK_EXAM_NODES
  );
  assert.equal(subtopicMatch.stageId, 'stage-tier-1');
  assert.equal(subtopicMatch.sectionId, 'sec-ga');
  assert.equal(subtopicMatch.examTopicId, 'sub-preamble');
  assert.equal(subtopicMatch.rootTopicId, 'top-polity');
  assert.equal(subtopicMatch.subtopicId, 'sub-preamble');
  assert.equal(subtopicMatch.matchedBy, 'subtopic');

  const synonymMatch = resolveQuestionTaxonomyFromNodes(
    { topic: 'Simplification' },
    MOCK_EXAM_NODES
  );
  assert.equal(synonymMatch.sectionId, 'sec-qa');
  assert.equal(synonymMatch.examTopicId, 'sub-simplification');

  const englishSynonym = resolveQuestionTaxonomyFromNodes(
    { topic: 'Synonyms' },
    MOCK_EXAM_NODES
  );
  assert.equal(englishSynonym.sectionId, 'sec-eng');
  assert.equal(englishSynonym.examTopicId, 'sub-synonym');

  const miscFallback = resolveQuestionTaxonomyFromNodes(
    {
      section: 'Quantitative Aptitude',
      topic: 'Unseen Exotic Topic',
    },
    MOCK_EXAM_NODES
  );
  assert.equal(miscFallback.sectionId, 'sec-qa');
  assert.equal(miscFallback.examTopicId, 'top-qa-misc');
  assert.equal(miscFallback.matchedBy, 'section_miscellaneous');

  const explicitPreserved = resolveQuestionTaxonomyFromNodes(
    {
      section_id: 'sec-ga',
      exam_topic_id: 'top-polity',
    },
    MOCK_EXAM_NODES
  );
  assert.equal(explicitPreserved.sectionId, 'sec-ga');
  assert.equal(explicitPreserved.examTopicId, 'top-polity');
  assert.equal(explicitPreserved.matchedBy, 'explicit_uuid');
});
