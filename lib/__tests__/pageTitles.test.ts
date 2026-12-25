// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import { archiveText, examSearchName, liveFormText, paperText, subjectText, topicText, yearText, libraryText } from '../pageTitles.ts';

const kptcl = { title: 'KPTCL Junior Powerman and Station Attendant 2027', vacancies: '1375', application_last_date: '2027-01-31', description: 'About.' };

test('an open form leads with its name, posts and last date', () => {
  const t = liveFormText({ ...kptcl, title: 'UP Police Constable 2026', vacancies: '2954' }, false);
  assert.equal(t.title, 'UP Police Constable 2026: 2,954 Posts, Last Date 31 Jan 2027');
  assert.equal(t.description, 'Last date 31 Jan 2027. About.');
});

test('a long form name keeps the last date and drops the posts', () => {
  assert.equal(liveFormText(kptcl, false).title, 'KPTCL Junior Powerman and Station Attendant 2027: Last Date 31 Jan');
});

test('an admission test never claims posts, and a closed form says so', () => {
  const cuet = { title: 'CUET PG 2027', vacancies: 'No posts', application_last_date: '2027-01-11' };
  assert.equal(liveFormText(cuet, false).title, 'CUET PG 2027: Last Date 11 Jan 2027, Apply Online');
  assert.equal(liveFormText(cuet, true).title, 'CUET PG 2027: Eligibility & Dates (Closed)');
});

test('a form with no last date shows no date', () => {
  const t = liveFormText({ title: 'BARC 2027', application_last_date: null }, false);
  assert.doesNotMatch(t.title + t.description, /N\/A|Last date/i);
});

test('paper names read the way students search', () => {
  const base = { hasSolutions: true, hasPdf: true, hasSolvedPdf: false, questionCount: 100 };
  assert.equal(paperText({ ...base, title: 'UPSC CSE 2018 CSAT PAPER' }).title, 'UPSC CSE Prelims 2018 CSAT Paper PDF & Solutions');
  assert.equal(paperText({ ...base, hasSolvedPdf: true, title: 'NEET UG 2026 RE-EXAM PYQ' }).title, 'NEET UG 2026 Re-Exam Question Paper PDF with Solutions');
  assert.doesNotMatch(paperText({ ...base, title: 'UPSC CSE 2024 GS PAPER', tier: 'Main Examination' }).title, /Prelims/);
  const bare = paperText({ title: 'NEET UG 2024 PYQ', hasSolutions: false, hasPdf: false, hasSolvedPdf: false, questionCount: 0 });
  assert.doesNotMatch(bare.title + bare.description, /PDF|solutions|timed/i);
});

test('exam pages use the short exam name and only claim what they hold', () => {
  const upsc = 'UPSC Civil Services (CSE) 2026';
  assert.equal(examSearchName(upsc), 'UPSC CSE');
  assert.equal(archiveText(upsc, [2018, 1995, 2026]).title, 'UPSC CSE Previous Year Papers with Solutions (1995–2026)');
  assert.doesNotMatch(archiveText(upsc, []).title, /Infinity|Papers/);
  assert.equal(yearText('NEET UG 2026', 2021, 1, true).title, 'NEET UG 2021 PYQs: Solved Questions & Paper PDF');
  assert.doesNotMatch(JSON.stringify(yearText(upsc, 2011, 2, false)), /PDF/);
  assert.equal(subjectText('SSC', 'Quantitative Aptitude', 'Tier 1 Examination', 0).title, 'SSC Quantitative Aptitude Syllabus: Tier 1 Topics List');
  assert.equal(subjectText('NEET UG 2026', 'Physics', null, 1135).title, 'NEET UG Physics PYQs & Chapter-wise Questions');
  assert.equal(topicText('NEET UG 2026', 'Physics', 'Laws of Motion', 20, 0).title, 'Laws of Motion: NEET UG Questions with Answers');
  assert.equal(libraryText(['UPSC', 'NEET']).title, 'UPSC & NEET Previous Year Question Papers with Solutions');
});
