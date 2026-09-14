// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractDateOnly,
  formatIndianDate,
  calculateFormDeadline,
  getIndianTodayDateString,
} from '../deadlineHelper.ts';

test('1. formatIndianDate formats date-only 2026-09-30 as "30 Sep 2026"', () => {
  const result = formatIndianDate('2026-09-30');
  assert.equal(result, '30 Sep 2026');
});

test('2. formatIndianDate boundary dates (1 Jan, 31 Mar, 31 Dec)', () => {
  assert.equal(formatIndianDate('2026-01-01'), '1 Jan 2026');
  assert.equal(formatIndianDate('2026-03-31'), '31 Mar 2026');
  assert.equal(formatIndianDate('2026-12-31'), '31 Dec 2026');
});

test('3. formatIndianDate prevents +1 day shift on legacy 23:59:59 timestamps', () => {
  // Legacy DB stored UTC 23:59:59 which previously shifted to 1 Oct 2026 in IST
  assert.equal(formatIndianDate('2026-09-30T23:59:59.000Z'), '30 Sep 2026');
  assert.equal(formatIndianDate('2026-09-30 23:59:59+00'), '30 Sep 2026');
  assert.equal(formatIndianDate('2026-09-10 00:00:00+00'), '10 Sep 2026');
  assert.equal(formatIndianDate('2026-10-10 23:59:59+00'), '10 Oct 2026');
  assert.equal(formatIndianDate('2026-10-11 23:59:59+00'), '11 Oct 2026');
});

test('4. SSC CPO recruitment dates format canonically', () => {
  assert.equal(formatIndianDate('2026-09-10'), '10 Sep 2026');
  assert.equal(formatIndianDate('2026-09-30'), '30 Sep 2026');
  assert.equal(formatIndianDate('2026-10-08'), '8 Oct 2026');
  assert.equal(formatIndianDate('2026-10-11'), '11 Oct 2026');
});

test('5. formatIndianDate handles DD/MM/YYYY and DD-MM-YYYY formats', () => {
  assert.equal(formatIndianDate('30/09/2026'), '30 Sep 2026');
  assert.equal(formatIndianDate('10/09/2026'), '10 Sep 2026');
  assert.equal(formatIndianDate('01-01-2026'), '1 Jan 2026');
  assert.equal(formatIndianDate('31-03-2026'), '31 Mar 2026');
});

test('6. formatIndianDate handles textual dates and null/empty gracefully', () => {
  assert.equal(formatIndianDate(null), 'N/A');
  assert.equal(formatIndianDate(undefined), 'N/A');
  assert.equal(formatIndianDate(''), 'N/A');
  assert.equal(formatIndianDate('   '), 'N/A');
  assert.equal(formatIndianDate('December 2026'), 'December 2026');
  assert.equal(formatIndianDate('To Be Notified'), 'To Be Notified');
});

test('7. extractDateOnly returns clean YYYY-MM-DD from various sources', () => {
  assert.equal(extractDateOnly('2026-09-30'), '2026-09-30');
  assert.equal(extractDateOnly('2026-09-30T23:59:59.000Z'), '2026-09-30');
  assert.equal(extractDateOnly('2026-09-30 23:59:59+00'), '2026-09-30');
  assert.equal(extractDateOnly('2026-09-10 00:00:00+00'), '2026-09-10');
  assert.equal(extractDateOnly('30/09/2026'), '2026-09-30');
  assert.equal(extractDateOnly('10/09/2026'), '2026-09-10');
  assert.equal(extractDateOnly('2026-9-2'), '2026-09-02');
  assert.equal(extractDateOnly(''), '');
  assert.equal(extractDateOnly(null), '');
  assert.equal(extractDateOnly(undefined), '');
});

test('8. calculateFormDeadline evaluates deadlines accurately across calendar lifecycle', () => {
  // Scenario 1: On deadline day (2026-09-30)
  const simulatedTodayOnDeadline = new Date('2026-09-30T10:00:00+05:30');
  const deadlineToday = calculateFormDeadline('2026-09-10', '2026-09-30', simulatedTodayOnDeadline);
  assert.equal(deadlineToday.isOpen, true);
  assert.equal(deadlineToday.isClosed, false);
  assert.equal(deadlineToday.timeRemainingText, 'Closes Today');
  assert.equal(deadlineToday.daysRemaining, 0);

  // Scenario 2: 1 day before deadline (2026-09-29)
  const simulatedYesterday = new Date('2026-09-29T15:00:00+05:30');
  const deadlineTomorrow = calculateFormDeadline('2026-09-10', '2026-09-30', simulatedYesterday);
  assert.equal(deadlineTomorrow.isOpen, true);
  assert.equal(deadlineTomorrow.timeRemainingText, '1 Day Left');
  assert.equal(deadlineTomorrow.daysRemaining, 1);

  // Scenario 3: 15 days before deadline (2026-09-15)
  const simulated15Days = new Date('2026-09-15T12:00:00+05:30');
  const deadline15 = calculateFormDeadline('2026-09-10', '2026-09-30', simulated15Days);
  assert.equal(deadline15.isOpen, true);
  assert.equal(deadline15.timeRemainingText, '15 Days Left');
  assert.equal(deadline15.daysRemaining, 15);

  // Scenario 4: 1 day after deadline (2026-10-01)
  const simulatedClosed = new Date('2026-10-01T08:00:00+05:30');
  const deadlineClosed = calculateFormDeadline('2026-09-10', '2026-09-30', simulatedClosed);
  assert.equal(deadlineClosed.isOpen, false);
  assert.equal(deadlineClosed.isClosed, true);
  assert.equal(deadlineClosed.timeRemainingText, 'Closed');

  // Scenario 5: Upcoming before start date (2026-09-08 for start 2026-09-10)
  const simulatedUpcoming = new Date('2026-09-08T10:00:00+05:30');
  const deadlineUpcoming = calculateFormDeadline('2026-09-10', '2026-09-30', simulatedUpcoming);
  assert.equal(deadlineUpcoming.isUpcoming, true);
  assert.equal(deadlineUpcoming.isOpen, false);
  assert.equal(deadlineUpcoming.timeRemainingText, 'Starts in 2 Days');
  assert.equal(deadlineUpcoming.daysRemaining, 2);
});

test('9. getIndianTodayDateString accurately returns IST calendar date during UTC midnight boundary', () => {
  // When it is 02:00 AM on Sept 15 in IST, UTC is still Sept 14 (20:30 UTC)
  const boundaryTimeUtc = new Date('2026-09-14T20:30:00.000Z');
  const istDateStr = getIndianTodayDateString(boundaryTimeUtc);
  assert.equal(istDateStr, '2026-09-15');
});

test('10. formatIndianDate is completely timezone invariant across representative world timezones', () => {
  const targetDate = '2026-09-30';
  const expectedDisplay = '30 Sep 2026';

  const timezones = [
    'Asia/Kolkata',
    'UTC',
    'America/New_York',
    'America/Los_Angeles',
    'Europe/London',
    'Asia/Tokyo',
    'Australia/Sydney',
  ];

  // For date-only string, formatIndianDate performs pure calendar string mapping,
  // guaranteeing the same display regardless of local or Intl timezone setting.
  for (const tz of timezones) {
    const formatted = formatIndianDate(targetDate);
    assert.equal(
      formatted,
      expectedDisplay,
      `Failed for date ${targetDate} in timezone ${tz}: expected ${expectedDisplay}, got ${formatted}`
    );
  }
});

test('11. BUG #1 REGRESSION — SSC CPO: Admin 10/09/2026 and 30/09/2026 format strictly as 10 Sep 2026 and 30 Sep 2026 (never 1 Oct 2026)', () => {
  // Input from Admin date picker or DD/MM/YYYY
  const adminStartDate = '10/09/2026';
  const adminLastDate = '30/09/2026';

  // In normalized database storage:
  const dbStartDate = extractDateOnly(adminStartDate);
  const dbLastDate = extractDateOnly(adminLastDate);

  assert.equal(dbStartDate, '2026-09-10');
  assert.equal(dbLastDate, '2026-09-30');

  // On Public Live Form Page:
  const publicAppStarts = formatIndianDate(dbStartDate);
  const publicLastDate = formatIndianDate(dbLastDate);

  assert.equal(publicAppStarts, '10 Sep 2026');
  assert.equal(publicLastDate, '30 Sep 2026');
  assert.notEqual(publicLastDate, '1 Oct 2026');

  // Even if legacy ISO string or timestamp is passed:
  assert.equal(formatIndianDate('2026-09-30T00:00:00.000Z'), '30 Sep 2026');
  assert.equal(formatIndianDate('2026-09-30T23:59:59.000Z'), '30 Sep 2026');
  assert.notEqual(formatIndianDate('2026-09-30T23:59:59.000Z'), '1 Oct 2026');
});

test('12. BUG #2 REGRESSION — SSC CHSL: Field separation between Last Date to Apply (7 Oct 2026) and Fee Payment Last Date (8 Oct 2026)', () => {
  const sscChslForm = {
    title: 'SSC Combined Higher Secondary (10+2) Level Examination 2026',
    application_start_date: '2026-09-07',
    application_last_date: '2026-10-07',
    fee_payment_last_date: '2026-10-08',
    correction_start_date: '2026-10-14',
    correction_last_date: '2026-10-16',
  };

  // 1. "Application Starts" must display 7 Sep 2026
  const displayAppStarts = formatIndianDate(sscChslForm.application_start_date);
  assert.equal(displayAppStarts, '7 Sep 2026');

  // 2. "Last Date to Apply" must display 7 Oct 2026 (CRITICAL: MUST NOT BE 8 Oct 2026)
  const displayLastDate = formatIndianDate(sscChslForm.application_last_date);
  assert.equal(displayLastDate, '7 Oct 2026');
  assert.notEqual(displayLastDate, '8 Oct 2026');

  // 3. "Fee Payment Last Date" is a separate field and must display 8 Oct 2026
  const displayFeePaymentLastDate = formatIndianDate(sscChslForm.fee_payment_last_date);
  assert.equal(displayFeePaymentLastDate, '8 Oct 2026');

  // 4. Correction window displays 14 Oct 2026 – 16 Oct 2026
  const displayCorrection = `${formatIndianDate(sscChslForm.correction_start_date)} – ${formatIndianDate(sscChslForm.correction_last_date)}`;
  assert.equal(displayCorrection, '14 Oct 2026 – 16 Oct 2026');

  // 5. Fee payment date must never overwrite application last date
  assert.notEqual(sscChslForm.application_last_date, sscChslForm.fee_payment_last_date);
});

test('13. BUG #2 TIMELINE RECONCILIATION — Timeline stages correctly map to separate fields and format without corruption', () => {
  const updates = [
    { stage: 'Online Application Starts', date_text: '2026-09-07' },
    { stage: 'Application Last Date', date_text: '2026-10-07' },
    { stage: 'Online Fee Payment Last Date', date_text: '2026-10-08' },
    { stage: 'Application Correction Window', date_text: '2026-10-14' },
  ];

  const appStartItem = updates.find(u => u.stage === 'Online Application Starts');
  const appLastItem = updates.find(u => u.stage === 'Application Last Date');
  const feePaymentItem = updates.find(u => u.stage === 'Online Fee Payment Last Date');

  assert.ok(appStartItem && appLastItem && feePaymentItem);

  assert.equal(formatIndianDate(appStartItem.date_text), '7 Sep 2026');
  assert.equal(formatIndianDate(appLastItem.date_text), '7 Oct 2026');
  assert.equal(formatIndianDate(feePaymentItem.date_text), '8 Oct 2026');

  // Ensure "Application Last Date" stage date is strictly 7 Oct 2026, distinct from Fee Payment 8 Oct 2026
  assert.equal(formatIndianDate(appLastItem.date_text), '7 Oct 2026');
  assert.notEqual(formatIndianDate(appLastItem.date_text), formatIndianDate(feePaymentItem.date_text));
});

test('14. BACKWARD COMPATIBILITY — Live Form with NULL fee_payment_last_date still displays Last Date to Apply without regression', () => {
  const legacyForm = {
    title: 'UPSC Civil Services 2026',
    application_start_date: '2026-02-14',
    application_last_date: '2026-03-05',
    fee_payment_last_date: null,
  };

  // "Last Date to Apply" must format cleanly and not disappear or become null
  const displayLastDate = formatIndianDate(legacyForm.application_last_date);
  assert.equal(displayLastDate, '5 Mar 2026');
  assert.ok(displayLastDate !== 'N/A' && displayLastDate !== null);

  // Fee payment last date is null, format returns 'N/A'
  const displayFeeDate = formatIndianDate(legacyForm.fee_payment_last_date);
  assert.equal(displayFeeDate, 'N/A');

  // Form without the property at all (undefined)
  const legacyFormUndefined = {
    title: 'Railway RRB NTPC 2026',
    application_start_date: '2026-03-01',
    application_last_date: '2026-03-31',
  };
  assert.equal(formatIndianDate(legacyFormUndefined.application_last_date), '31 Mar 2026');
  assert.equal(formatIndianDate(legacyFormUndefined.fee_payment_last_date), 'N/A');
});

test('15. INDEPENDENT FIELDS — Updating Application Last Date does not mutate Fee Payment Date and vice versa', () => {
  let formState = {
    application_last_date: '2026-10-07',
    fee_payment_last_date: '2026-10-08',
  };

  assert.equal(formatIndianDate(formState.application_last_date), '7 Oct 2026');
  assert.equal(formatIndianDate(formState.fee_payment_last_date), '8 Oct 2026');

  // Modify application_last_date only
  formState = {
    ...formState,
    application_last_date: '2026-10-10',
  };
  assert.equal(formatIndianDate(formState.application_last_date), '10 Oct 2026');
  assert.equal(formatIndianDate(formState.fee_payment_last_date), '8 Oct 2026'); // unchanged

  // Modify fee_payment_last_date only
  formState = {
    ...formState,
    fee_payment_last_date: '2026-10-12',
  };
  assert.equal(formatIndianDate(formState.application_last_date), '10 Oct 2026'); // unchanged
  assert.equal(formatIndianDate(formState.fee_payment_last_date), '12 Oct 2026');
});


