import { test } from 'node:test';
import assert from 'node:assert/strict';
import { joinPairs, joinSteps, listSteps, parsePairs, slugify, splitSteps } from '../formText.ts';
import { checkLiveForm, EMPTY_DRAFT, latestExamDay, type EditorDraft } from '../editorChecks.ts';
import { parseFeeRows } from '../feeSummary.ts';
import { parseAgeRelaxationRules } from '../../utils/ageEligibility.ts';

const TODAY = '2026-12-22';
const NOTICE = [{ type: 'Official Notification', url: 'https://ssc.gov.in/notice.pdf' }];

const complete: EditorDraft = {
  ...EMPTY_DRAFT,
  title: 'SSC CGL 2027',
  organization: 'Staff Selection Commission',
  category: 'SSC',
  vacancies: '14,582',
  startDate: '2026-12-22',
  lastDate: '2027-01-21',
  examDate: 'June 2027',
  eligibility: 'Graduate',
  fee: 'General/OBC: ₹100 | SC/ST/Female: ₹0',
  applyUrl: 'https://ssc.gov.in',
};

const fields = (draft: Partial<EditorDraft>, level: string, docs = NOTICE) =>
  checkLiveForm({ ...complete, ...draft }, docs, TODAY).filter((i) => i.level === level).map((i) => i.field);

test('fee rows survive a round trip and are read by the public page', () => {
  const rows = parsePairs('General/OBC: ₹1,000 | SC/ST/Female: ₹0', 'fee');
  assert.deepEqual(rows, [{ label: 'General/OBC', value: '₹1,000' }, { label: 'SC/ST/Female', value: '₹0' }]);
  assert.equal(joinPairs(rows!, 'fee'), 'General/OBC: ₹1,000 | SC/ST/Female: ₹0');
  assert.equal(joinPairs([{ label: 'All', value: '250' }], 'fee'), 'All: ₹250');
  assert.deepEqual(parseFeeRows(joinPairs(rows!, 'fee')), [
    { category: 'General/OBC', amount: '₹1,000' },
    { category: 'SC/ST/Female', amount: '₹0' },
  ]);
});

test('relaxation rows feed the age checker', () => {
  const text = joinPairs([{ label: 'SC/ST', value: '5' }, { label: 'OBC', value: '3 years' }], 'relaxation');
  assert.equal(text, 'SC/ST: 5 years, OBC: 3 years');
  assert.deepEqual(parseAgeRelaxationRules(text).map((r) => r.years), [0, 5, 3]);
});

test('free text is kept as text, and unfinished rows are not saved', () => {
  assert.equal(parsePairs('As per government rules', 'relaxation'), null);
  assert.deepEqual(parsePairs('', 'fee'), []);
  assert.equal(joinPairs([{ label: 'SC/ST', value: '' }, { label: '', value: '3' }], 'relaxation'), '');
});

test('selection steps keep commas once they are written with arrows', () => {
  const steps = ['Written test', 'PET, PST', 'Medical'];
  assert.deepEqual(listSteps(joinSteps(steps)), steps);
  assert.deepEqual(splitSteps('Tier-1 (CBT), Tier-2 (CBT), Document Verification'), ['Tier-1 (CBT)', 'Tier-2 (CBT)', 'Document Verification']);
  assert.deepEqual(splitSteps('Written test only'), []);
});

test('a complete form has nothing to fix', () => {
  assert.deepEqual(checkLiveForm(complete, NOTICE, TODAY), []);
});

test('an empty form names every field that is needed', () => {
  const issues = checkLiveForm(EMPTY_DRAFT, [], TODAY);
  assert.deepEqual(issues.filter((i) => i.level === 'draft').map((i) => i.field), ['title', 'organization', 'category', 'startDate', 'lastDate']);
  assert.deepEqual(issues.filter((i) => i.level === 'publish').map((i) => i.field), ['eligibility', 'fee', 'applyUrl']);
});

test('dates that cannot be right are caught', () => {
  assert.deepEqual(fields({ lastDate: '2026-12-01' }, 'publish'), ['lastDate']);
  assert.deepEqual(fields({ correctionStart: '2027-02-05', correctionLast: '2027-02-01' }, 'publish'), ['correctionLast']);
  assert.deepEqual(fields({ lastDate: '2028-07-05', examDate: 'December 2026' }, 'warning'), ['lastDate', 'examDate']);
  assert.deepEqual(fields({ startDate: '2026-11-01', lastDate: '2026-12-21' }, 'warning'), ['lastDate']);
});

test('an exam in the same month as the last date is fine', () => {
  assert.equal(latestExamDay('December 2026'), Date.UTC(2026, 11, 31));
  assert.equal(latestExamDay('Feb 2028'), Date.UTC(2028, 1, 29));
  assert.equal(latestExamDay('To be notified'), null);
  assert.deepEqual(fields({ examDate: 'January 2027' }, 'warning'), []);
});

test('unsafe links stop a draft too', () => {
  assert.deepEqual(fields({ applyUrl: 'javascript:alert(1)' }, 'draft'), ['applyUrl']);
  assert.deepEqual(fields({ website: 'ssc.gov.in' }, 'draft'), ['website']);
});

test('a title without English letters needs its own web address', () => {
  assert.equal(slugify('SSC CGL 2027!'), 'ssc-cgl-2027');
  assert.deepEqual(fields({ title: 'बिहार पुलिस' }, 'draft'), ['slug']);
  assert.deepEqual(fields({ title: 'बिहार पुलिस', slug: 'bihar-police' }, 'draft'), []);
});

test('a missing notification PDF and odd ages are pointed out', () => {
  assert.deepEqual(fields({}, 'warning', []), ['documents']);
  assert.deepEqual(fields({ ageMin: 30, ageMax: 21 }, 'publish'), ['ageMax']);
  assert.deepEqual(fields({ ageMin: 18, ageMax: null }, 'publish'), []);
});
