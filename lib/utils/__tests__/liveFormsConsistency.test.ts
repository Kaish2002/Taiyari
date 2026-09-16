// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getLiveFormLifecycleStatus,
  computeLiveFormsMetrics,
  getDontMissTheseForms,
  normalizePublicationStatus,
  isFormPublished,
} from '../../live-forms/liveFormsService.ts';
import { normalizeLiveFormJson } from '../../live-forms/liveFormNormalizer.ts';

// Mock 6 canonical production forms as of 2026-09-15
function createSixSampleForms() {
  return [
    {
      id: '1',
      title: 'IBPS RRB Officer Scale I Recruitment 2026',
      slug: 'ibps-rrb-officer-scale-i-recruitment-2026',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: '2026-09-21',
      created_at: '2026-09-15T07:54:42.584Z',
    },
    {
      id: '2',
      title: 'IBPS RRB Office Assistant (Multipurpose) Recruitment 2026',
      slug: 'ibps-rrb-office-assistant-recruitment-2026',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: '2026-09-21',
      created_at: '2026-09-15T07:22:38.553Z',
    },
    {
      id: '3',
      title: 'SSC Junior Engineer Examination 2026',
      slug: 'ssc-je-recruitment-2026',
      status: 'published',
      application_start_date: '2026-09-02',
      application_last_date: '2026-09-22',
      created_at: '2026-09-14T21:02:33.114Z',
    },
    {
      id: '4',
      title: 'SSC Combined Higher Secondary (10+2) Level Examination 2026',
      slug: 'ssc-chsl-recruitment-2026',
      status: 'published',
      application_start_date: '2026-09-07',
      application_last_date: '2026-10-07',
      created_at: '2026-09-14T20:56:13.805Z',
    },
    {
      id: '5',
      title: 'SSC Sub-Inspector (CPO) Recruitment 2026',
      slug: 'ssc-cpo-recruitment-2026',
      status: 'published',
      application_start_date: '2026-09-10',
      application_last_date: '2026-09-30',
      created_at: '2026-09-14T20:45:52.352Z',
    },
    {
      id: '6',
      title: 'India Post GDS Recruitment 2026',
      slug: 'india-post-gds-recruitment-2026',
      status: 'published',
      application_start_date: '2026-09-02',
      application_last_date: '2026-09-21',
      created_at: '2026-09-02T06:37:02.588Z',
    },
  ];
}

const SIMULATED_TODAY_IST = new Date('2026-09-15T12:00:00+05:30');

test('TEST 1: Six live forms → Open Applications = 6', () => {
  const forms = createSixSampleForms();
  const metrics = computeLiveFormsMetrics(forms, SIMULATED_TODAY_IST);
  assert.equal(metrics.openCount, 6);
});

test('TEST 2: Five live + one closed → Open Applications = 5', () => {
  const forms = createSixSampleForms();
  // Expire form 6
  forms[5].application_last_date = '2026-09-10';

  const metrics = computeLiveFormsMetrics(forms, SIMULATED_TODAY_IST);
  assert.equal(metrics.openCount, 5);

  const closedStatus = getLiveFormLifecycleStatus(forms[5], SIMULATED_TODAY_IST);
  assert.equal(closedStatus.isOpen, false);
  assert.equal(closedStatus.isClosed, true);
  assert.equal(closedStatus.status, 'CLOSED');
});

test('TEST 3: Newly created live form → count immediately increases', () => {
  const forms = createSixSampleForms();
  const initialMetrics = computeLiveFormsMetrics(forms, SIMULATED_TODAY_IST);
  assert.equal(initialMetrics.openCount, 6);

  const newForm = {
    id: '7',
    title: 'UPSC Civil Services Examination 2026',
    slug: 'upsc-cse-2026',
    status: 'published',
    application_start_date: '2026-09-10',
    application_last_date: '2026-10-10',
    created_at: '2026-09-15T12:00:00.000Z',
  };

  const updatedForms = [...forms, newForm];
  const updatedMetrics = computeLiveFormsMetrics(updatedForms, SIMULATED_TODAY_IST);
  assert.equal(updatedMetrics.openCount, 7);
});

test('TEST 4: Updating applicationLastDate from future to today/expired updates status correctly', () => {
  const form = {
    application_start_date: '2026-09-01',
    application_last_date: '2026-09-25',
  };

  // 1. Future date: Open (>3 days left)
  const futureStatus = getLiveFormLifecycleStatus(form, SIMULATED_TODAY_IST);
  assert.equal(futureStatus.isOpen, true);
  assert.equal(futureStatus.status, 'APPLICATIONS_OPEN');
  assert.equal(futureStatus.daysRemaining, 10);

  // 2. Updated to today (2026-09-15): Closes Today (Closing Soon)
  form.application_last_date = '2026-09-15';
  const todayStatus = getLiveFormLifecycleStatus(form, SIMULATED_TODAY_IST);
  assert.equal(todayStatus.isOpen, true);
  assert.equal(todayStatus.isClosingSoon, true);
  assert.equal(todayStatus.status, 'CLOSING_SOON');
  assert.equal(todayStatus.daysRemaining, 0);
  assert.equal(todayStatus.timeRemainingText, 'Closes Today');

  // 3. Updated to yesterday (2026-09-14): Closed
  form.application_last_date = '2026-09-14';
  const closedStatus = getLiveFormLifecycleStatus(form, SIMULATED_TODAY_IST);
  assert.equal(closedStatus.isOpen, false);
  assert.equal(closedStatus.isClosed, true);
  assert.equal(closedStatus.status, 'CLOSED');
});

test('TEST 5: Application with applicationLastDate = today remains OPEN throughout today in IST', () => {
  const form = {
    application_start_date: '2026-09-01',
    application_last_date: '2026-09-21',
  };

  // Morning 09:00 IST on 2026-09-21
  const morningIST = new Date('2026-09-21T09:00:00+05:30');
  const morningStatus = getLiveFormLifecycleStatus(form, morningIST);
  assert.equal(morningStatus.isOpen, true);
  assert.equal(morningStatus.isClosed, false);
  assert.equal(morningStatus.daysRemaining, 0);
  assert.equal(morningStatus.timeRemainingText, 'Closes Today');

  // Late evening 23:59 IST on 2026-09-21
  const nightIST = new Date('2026-09-21T23:59:59+05:30');
  const nightStatus = getLiveFormLifecycleStatus(form, nightIST);
  assert.equal(nightStatus.isOpen, true);
  assert.equal(nightStatus.isClosed, false);
  assert.equal(nightStatus.daysRemaining, 0);
  assert.equal(nightStatus.timeRemainingText, 'Closes Today');

  // Next day 00:01 IST on 2026-09-22: Closes
  const nextDayIST = new Date('2026-09-22T00:01:00+05:30');
  const nextDayStatus = getLiveFormLifecycleStatus(form, nextDayIST);
  assert.equal(nextDayStatus.isOpen, false);
  assert.equal(nextDayStatus.isClosed, true);
});

test('TEST 6: Application with applicationStartDate tomorrow is not OPEN (it is UPCOMING)', () => {
  const tomorrowForm = {
    application_start_date: '2026-09-16',
    application_last_date: '2026-10-16',
  };

  const status = getLiveFormLifecycleStatus(tomorrowForm, SIMULATED_TODAY_IST);
  assert.equal(status.isOpen, false);
  assert.equal(status.isUpcoming, true);
  assert.equal(status.status, 'UPCOMING');
  assert.equal(status.daysRemaining, 1);
  assert.equal(status.timeRemainingText, 'Starts Tomorrow');
});

test('TEST 7: Status normalizer maps "LIVE" and "active" to "published"', () => {
  assert.equal(normalizePublicationStatus('LIVE'), 'published');
  assert.equal(normalizePublicationStatus('live'), 'published');
  assert.equal(normalizePublicationStatus('active'), 'published');
  assert.equal(normalizePublicationStatus('Active'), 'published');
  assert.equal(normalizePublicationStatus('open'), 'published');
  assert.equal(normalizePublicationStatus('published'), 'published');
  assert.equal(normalizePublicationStatus('draft'), 'draft');
  assert.equal(normalizePublicationStatus('archived'), 'archived');
  assert.equal(normalizePublicationStatus(null), 'published');
  assert.equal(normalizePublicationStatus(undefined), 'published');

  // In liveFormNormalizer JSON import:
  const normalized = normalizeLiveFormJson({
    title: 'IBPS RRB Officer Scale I',
    status: 'LIVE',
  } as any);
  assert.equal(normalized.status, 'published');
});

test('TEST 8: No hardcoded count exists — metrics derive purely from dataset length and dates', () => {
  const forms = createSixSampleForms();
  const metrics6 = computeLiveFormsMetrics(forms, SIMULATED_TODAY_IST);
  assert.equal(metrics6.openCount, 6);

  // Removing 3 forms reduces count to 3
  const metrics3 = computeLiveFormsMetrics(forms.slice(0, 3), SIMULATED_TODAY_IST);
  assert.equal(metrics3.openCount, 3);

  // Empty dataset returns 0
  const metrics0 = computeLiveFormsMetrics([], SIMULATED_TODAY_IST);
  assert.equal(metrics0.openCount, 0);
  assert.equal(metrics0.closingSoonCount, 0);
  assert.equal(metrics0.startingSoonCount, 0);
  assert.equal(metrics0.newThisWeekCount, 0);
});

test('TEST 9: Public list count and displayed live cards come from the same dataset', () => {
  const forms = createSixSampleForms();
  const metrics = computeLiveFormsMetrics(forms, SIMULATED_TODAY_IST);

  // Filter forms exactly as the catalog does for 'open'
  const displayedOpenCards = forms.filter((f) => {
    const l = getLiveFormLifecycleStatus(f, SIMULATED_TODAY_IST);
    return l.isOpen && !l.isClosed;
  });

  assert.equal(displayedOpenCards.length, metrics.openCount);
  assert.equal(displayedOpenCards.length, 6);
});

test('TEST 10: Changing one record cannot cause Admin and public counts to diverge', () => {
  const forms = createSixSampleForms();

  // Legacy scenario: form has status = 'LIVE'
  forms[0].status = 'LIVE';

  // Published filter:
  const publicEligibleForms = forms.filter((f) => isFormPublished(f.status));
  assert.equal(publicEligibleForms.length, 6);

  const publicMetrics = computeLiveFormsMetrics(publicEligibleForms, SIMULATED_TODAY_IST);
  assert.equal(publicMetrics.openCount, 6);

  // Admin evaluation of active forms:
  const adminActiveForms = forms.filter((f) => {
    const l = getLiveFormLifecycleStatus(f, SIMULATED_TODAY_IST);
    return isFormPublished(f.status) && l.isOpen;
  });

  assert.equal(adminActiveForms.length, 6);
  assert.equal(adminActiveForms.length, publicMetrics.openCount);
});

test('TEST 11: Correction window status is recognized when application date has passed', () => {
  const formInCorrection = {
    application_start_date: '2026-08-01',
    application_last_date: '2026-09-10', // passed
    correction_start_date: '2026-09-14',
    correction_last_date: '2026-09-18', // active now
  };

  const status = getLiveFormLifecycleStatus(formInCorrection, SIMULATED_TODAY_IST);
  assert.equal(status.isOpen, false);
  assert.equal(status.isClosed, false);
  assert.equal(status.isCorrectionWindow, true);
  assert.equal(status.status, 'CORRECTION_WINDOW');
  assert.equal(status.daysRemaining, 3);
});
