import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageRange, canShowInViewer, isAdmissionTest } from '../formFacts.ts';

test('entrance tests are told apart from job openings', () => {
  assert.equal(isAdmissionTest({ category: 'CUET', vacancies: null }), true);
  assert.equal(isAdmissionTest({ category: 'Other', vacancies: 'No posts' }), true);
  assert.equal(isAdmissionTest({ category: 'Banking', vacancies: '40' }), false);
  // A job whose number of posts is not announced yet is still a job.
  assert.equal(isAdmissionTest({ category: 'Other', vacancies: null }), false);
  // A recruitment filed under an exam category, with posts, is a job.
  assert.equal(isAdmissionTest({ category: 'NEET', vacancies: '250 Posts' }), false);
});

test('the age range reads well when the notice sets only one limit', () => {
  assert.equal(ageRange({ age_min: 21, age_max: 28 }), '21 to 28 years');
  assert.equal(ageRange({ age_min: null, age_max: 27 }), 'Up to 27 years');
  assert.equal(ageRange({ age_min: 18, age_max: null }), '18 years or more');
  assert.equal(ageRange({ age_min: null, age_max: null }), '');
});

test('only files of this website open in the page viewer', () => {
  assert.equal(canShowInViewer({ url: '', storage_path: 'live-forms/notice.pdf' }), true);
  assert.equal(canShowInViewer({ url: 'https://abc.supabase.co/storage/v1/object/sign/documents/a.pdf?token=1' }), true);
  assert.equal(canShowInViewer({ url: '/files/notice.pdf' }), true);
  assert.equal(canShowInViewer({ url: 'https://www.upsc.gov.in/uploads/notice.pdf' }), false);
  assert.equal(canShowInViewer({ url: '//www.upsc.gov.in/notice.pdf' }), false);
  assert.equal(canShowInViewer({ url: '' }), false);
});
