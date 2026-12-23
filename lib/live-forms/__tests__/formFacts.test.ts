import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ageRange, canShowInViewer, isAdmissionTest, shortOrganization, testLeadsTo } from '../formFacts.ts';

test('entrance tests are told apart from job openings', () => {
  assert.equal(isAdmissionTest({ category: 'CUET', vacancies: null }), true);
  assert.equal(isAdmissionTest({ category: 'Other', vacancies: 'No posts' }), true);
  assert.equal(isAdmissionTest({ category: 'Banking', vacancies: '40' }), false);
  // A job whose number of posts is not announced yet is still a job.
  assert.equal(isAdmissionTest({ category: 'Other', vacancies: null }), false);
  // A recruitment filed under an exam category, with posts, is a job.
  assert.equal(isAdmissionTest({ category: 'NEET', vacancies: '250 Posts' }), false);
});

test('a test says whether it leads to admission or to a certificate', () => {
  const leads = (title: string, category = 'Teaching') => testLeadsTo({ title, category, vacancies: 'No posts' });
  for (const title of ['UPTET 2026 (UP Teacher Eligibility Test)', 'CTET July 2027', 'Bihar STET 2027', 'HTET 2026', 'UGC NET June 2027']) {
    assert.equal(leads(title), 'Certificate', title);
  }
  for (const title of ['Bihar DElEd Entrance Exam 2027', 'JEECUP 2027 (UP Polytechnic)', 'CMAT 2027']) {
    assert.equal(leads(title), 'Admission', title);
  }
  assert.equal(testLeadsTo({ title: 'NEET UG 2027', category: 'NEET', vacancies: null }), 'Admission');
  assert.equal(testLeadsTo({ title: 'CUET (PG) 2027', category: 'CUET', vacancies: null }), 'Admission');
  // A recruitment that asks for the test is still a job.
  assert.equal(testLeadsTo({ title: 'UPTET qualified teachers', category: 'Teaching', vacancies: '500' }), null);
});

test('the ticket shows the short name of the organisation', () => {
  assert.equal(shortOrganization('Union Public Service Commission (UPSC)'), 'UPSC');
  assert.equal(shortOrganization('Himachal Pradesh Rajya Chayan Aayog (HPRCA), Hamirpur'), 'HPRCA');
  assert.equal(shortOrganization('Kerala Public Service Commission (Kerala PSC)'), 'Kerala PSC');
  assert.equal(shortOrganization('NHPC Limited'), 'NHPC Limited');
  assert.equal(shortOrganization('Railway Board (all zones and production units)'), 'Railway Board (all zones and production units)');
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
