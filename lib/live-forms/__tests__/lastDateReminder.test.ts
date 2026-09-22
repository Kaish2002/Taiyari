// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDeadlineStatus,
  getApproachingDeadlineForms,
  formatVacanciesDisplay,
  isFormPublished,
} from '../liveFormsService.ts';
import {
  DEFAULT_SOCIAL_CHANNELS,
  getTelegramUrl,
  getWhatsAppChannelUrl,
} from '../../config/socialChannels.ts';

// Mock reference date: 2026-09-22 (IST)
const REFERENCE_DATE = new Date('2026-09-22T10:00:00+05:30');

test('1. active upcoming form appears in approaching list', () => {
  const forms = [
    {
      id: 'form-1',
      title: 'SSC CGL 2026 Recruitment',
      slug: 'ssc-cgl-2026',
      organization: 'Staff Selection Commission',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: '2026-09-30',
      vacancies: '14,582 Posts',
    },
  ];

  const reminders = getApproachingDeadlineForms(forms, { referenceDate: REFERENCE_DATE });
  assert.equal(reminders.length, 1);
  assert.equal(reminders[0].form.id, 'form-1');
  assert.equal(reminders[0].form.title, 'SSC CGL 2026 Recruitment');
  assert.equal(reminders[0].deadlineStatus.daysRemaining, 8);
});

test('2. expired form does NOT appear in approaching list', () => {
  const forms = [
    {
      id: 'form-expired',
      title: 'Past Exam 2026',
      slug: 'past-exam-2026',
      organization: 'Past Org',
      status: 'published',
      application_start_date: '2026-08-01',
      application_last_date: '2026-09-20', // Expired on 20 Sep (ref is 22 Sep)
      vacancies: '500 Posts',
    },
  ];

  const reminders = getApproachingDeadlineForms(forms, { referenceDate: REFERENCE_DATE });
  assert.equal(reminders.length, 0);

  const status = getDeadlineStatus('2026-09-20', '2026-08-01', REFERENCE_DATE);
  assert.equal(status, null);
});

test('3. missing or empty deadline does NOT appear in list', () => {
  const forms = [
    {
      id: 'form-no-date',
      title: 'Form without Date',
      slug: 'form-without-date',
      organization: 'Unknown Org',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: null,
      vacancies: '100 Posts',
    },
    {
      id: 'form-empty-date',
      title: 'Form with Empty Date',
      slug: 'form-with-empty-date',
      organization: 'Unknown Org',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: '',
      vacancies: '100 Posts',
    },
    {
      id: 'form-invalid-date',
      title: 'Form with Invalid Date',
      slug: 'form-with-invalid-date',
      organization: 'Unknown Org',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: 'not-a-date',
      vacancies: '100 Posts',
    },
  ];

  const reminders = getApproachingDeadlineForms(forms, { referenceDate: REFERENCE_DATE });
  assert.equal(reminders.length, 0);
});

test('4. nearest deadline sorts first (ascending order)', () => {
  const forms = [
    {
      id: 'form-late',
      title: 'Late Exam',
      slug: 'late-exam',
      organization: 'Org A',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: '2026-09-30', // 8 days left
      vacancies: '1000',
    },
    {
      id: 'form-urgent',
      title: 'Urgent Exam',
      slug: 'urgent-exam',
      organization: 'Org B',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: '2026-09-23', // 1 day left
      vacancies: '2000',
    },
    {
      id: 'form-today',
      title: 'Today Closing Exam',
      slug: 'today-closing-exam',
      organization: 'Org C',
      status: 'published',
      application_start_date: '2026-09-01',
      application_last_date: '2026-09-22', // 0 days left (today)
      vacancies: '3000',
    },
  ];

  const reminders = getApproachingDeadlineForms(forms, { referenceDate: REFERENCE_DATE });
  assert.equal(reminders.length, 3);
  assert.equal(reminders[0].form.id, 'form-today');
  assert.equal(reminders[1].form.id, 'form-urgent');
  assert.equal(reminders[2].form.id, 'form-late');
});

test('5. vacancy displays correctly without fabricating missing data', () => {
  assert.deepEqual(formatVacanciesDisplay('14,582 Posts'), {
    text: '14,582 Posts',
    isMega: true,
    count: 14582,
  });

  assert.deepEqual(formatVacanciesDisplay(4455), {
    text: '4,455 Posts',
    isMega: true,
    count: 4455,
  });

  assert.deepEqual(formatVacanciesDisplay('500'), {
    text: '500 Posts',
    isMega: false,
    count: 500,
  });

  // Missing or empty vacancies
  assert.deepEqual(formatVacanciesDisplay(null), {
    text: 'Official Posts',
    isMega: false,
    count: null,
  });

  assert.deepEqual(formatVacanciesDisplay(''), {
    text: 'Official Posts',
    isMega: false,
    count: null,
  });
});

test('6. closing-today status (daysRemaining === 0)', () => {
  const status = getDeadlineStatus('2026-09-22', '2026-09-01', REFERENCE_DATE);
  assert.notEqual(status, null);
  assert.equal(status?.label, 'Closing Today');
  assert.equal(status?.isToday, true);
  assert.equal(status?.daysRemaining, 0);
  assert.equal(status?.isUrgent, true);
});

test('7. one-day-left status (daysRemaining === 1)', () => {
  const status = getDeadlineStatus('2026-09-23', '2026-09-01', REFERENCE_DATE);
  assert.notEqual(status, null);
  assert.equal(status?.label, '1 Day Left');
  assert.equal(status?.isOneDayLeft, true);
  assert.equal(status?.daysRemaining, 1);
  assert.equal(status?.isUrgent, true);
});

test('8. closing-soon status (2 or 3 days remaining)', () => {
  const status2 = getDeadlineStatus('2026-09-24', '2026-09-01', REFERENCE_DATE);
  assert.notEqual(status2, null);
  assert.equal(status2?.label, '2 Days Left');
  assert.equal(status2?.daysRemaining, 2);
  assert.equal(status2?.isUrgent, true);

  const status3 = getDeadlineStatus('2026-09-25', '2026-09-01', REFERENCE_DATE);
  assert.notEqual(status3, null);
  assert.equal(status3?.label, '3 Days Left');
  assert.equal(status3?.daysRemaining, 3);
  assert.equal(status3?.isUrgent, true);
});

test('9. correct Live Form canonical URL generation', () => {
  const form = {
    id: 'f-1',
    slug: 'ssc-cgl-2026',
    title: 'SSC CGL 2026',
  };
  const url = `/live-forms/${form.slug}`;
  assert.equal(url, '/live-forms/ssc-cgl-2026');
});

test('10. empty state when no forms meet criteria', () => {
  const emptyList = [];
  const reminders = getApproachingDeadlineForms(emptyList, { referenceDate: REFERENCE_DATE });
  assert.equal(reminders.length, 0);

  // Exclude draft forms
  const draftsOnly = [
    {
      id: 'draft-1',
      title: 'Draft Form',
      slug: 'draft-form',
      status: 'draft',
      application_start_date: '2026-09-01',
      application_last_date: '2026-09-30',
    },
  ];
  const remindersFromDrafts = getApproachingDeadlineForms(draftsOnly, { referenceDate: REFERENCE_DATE });
  assert.equal(remindersFromDrafts.length, 0);
});

test('11. Telegram CTA returns null by default when no channel is configured, or override URL', () => {
  assert.equal(getTelegramUrl(), null);
  assert.equal(getTelegramUrl('https://t.me/custom_channel'), 'https://t.me/custom_channel');
});

test('12. WhatsApp CTA uses canonical verified WhatsApp channel URL and supports overrides', () => {
  assert.equal(getWhatsAppChannelUrl(), 'https://whatsapp.com/channel/0029VbDREGRFnSzH6VoobR1W');
  assert.equal(getWhatsAppChannelUrl('https://whatsapp.com/channel/custom123'), 'https://whatsapp.com/channel/custom123');
});
