// @ts-nocheck - Native Node test runner with direct .ts extension imports
/**
 * Tests for the standalone Age Calculator page use-cases.
 * All age arithmetic is delegated to the shared calculateCompletedAge
 * utility — these tests verify both the engine correctness in calculator
 * contexts AND the derived statistics (total days, next birthday, etc.)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompletedAge,
  parseDateParts,
} from '../ageEligibility.ts';

// ─── Helper: compute total days (timezone-safe) ───────────────────────────────

function computeTotalDays(dobStr, asOfStr) {
  const dob = parseDateParts(dobStr);
  const asOf = parseDateParts(asOfStr);
  if (!dob || !asOf) return -1;
  const dobDate = new Date(dob.year, dob.month - 1, dob.day);
  const asOfDate = new Date(asOf.year, asOf.month - 1, asOf.day);
  return Math.floor((asOfDate.getTime() - dobDate.getTime()) / 86400000);
}

// ─── Test 1: Normal DOB ───────────────────────────────────────────────────────

test('1. Normal DOB: 1998-05-15 as of 2026-09-15 → 28 Years 4 Months 0 Days', () => {
  const age = calculateCompletedAge('1998-05-15', '2026-09-15');
  assert.equal(age.years, 28);
  assert.equal(age.months, 4);
  assert.equal(age.days, 0);
  assert.equal(age.formattedAge, '28 Years, 4 Months, 0 Days');
});

// ─── Test 2: Exact birthday (birthday is today) ───────────────────────────────

test('2. Exact birthday: DOB 2000-09-16 as of 2026-09-16 → 26 Years 0 Months 0 Days', () => {
  const age = calculateCompletedAge('2000-09-16', '2026-09-16');
  assert.equal(age.years, 26);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
});

// ─── Test 3: One day before birthday ─────────────────────────────────────────

test('3. One day before birthday: DOB 2000-09-16 as of 2026-09-15 → 25 Years 11 Months 30 Days', () => {
  // Birthday tomorrow: Sep 16. Today: Sep 15.
  // Borrow from August (31 days): days = 15 - 16 + 31 = 30, months = 9-9-1 = -1 → borrow year
  const age = calculateCompletedAge('2000-09-16', '2026-09-15');
  assert.equal(age.years, 25);
  assert.equal(age.months, 11);
  assert.equal(age.days, 30);
});

// ─── Test 4: One day after birthday ──────────────────────────────────────────

test('4. One day after birthday: DOB 2000-09-14 as of 2026-09-15 → 26 Years 0 Months 1 Day', () => {
  const age = calculateCompletedAge('2000-09-14', '2026-09-15');
  assert.equal(age.years, 26);
  assert.equal(age.months, 0);
  assert.equal(age.days, 1);
});

// ─── Test 5: Leap year — non-Feb-29 DOB across multiple leap years ────────────

test('5. Leap year: DOB 2004-03-01 as of 2024-03-01 → exactly 20 Years 0 Months 0 Days', () => {
  const age = calculateCompletedAge('2004-03-01', '2024-03-01');
  assert.equal(age.years, 20);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
});

// ─── Test 6: February 29 DOB on a leap-year reference date ───────────────────

test('6. Feb 29 DOB: 2000-02-29 as of 2024-02-29 → 24 Years 0 Months 0 Days', () => {
  const age = calculateCompletedAge('2000-02-29', '2024-02-29');
  assert.equal(age.years, 24);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
  assert.equal(age.formattedAge, '24 Years, 0 Months, 0 Days');
});

// ─── Test 7: Same DOB and as-of date ─────────────────────────────────────────

test('7. Same DOB and as-of date → 0 Years 0 Months 0 Days (isExactCutoff = true)', () => {
  const age = calculateCompletedAge('2000-06-15', '2000-06-15');
  assert.equal(age.years, 0);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
  assert.equal(age.isExactCutoff, true);
});

// ─── Test 8: Future DOB throws ────────────────────────────────────────────────

test('8. Future DOB: throws with a meaningful message', () => {
  assert.throws(
    () => calculateCompletedAge('2030-01-01', '2026-09-16'),
    (err) => {
      assert.ok(err instanceof Error);
      assert.match(err.message, /future|after the reference/i);
      return true;
    },
  );
});

// ─── Test 9: as-of date before DOB throws ────────────────────────────────────

test('9. as-of date before DOB: throws', () => {
  assert.throws(
    () => calculateCompletedAge('2026-09-16', '2000-01-01'),
    (err) => {
      assert.ok(err instanceof Error);
      return true;
    },
  );
});

// ─── Test 10: Month-end borrow (January 31 DOB) ───────────────────────────────

test('10. Month-end: DOB 2000-01-31 as of 2026-02-28 → 26 Years 0 Months 28 Days', () => {
  // months = Feb(2) - Jan(1) = 1, days = 28 - 31 = -3
  // Borrow from Jan (31 days): days = -3 + 31 = 28, months = 1 - 1 = 0
  const age = calculateCompletedAge('2000-01-31', '2026-02-28');
  assert.equal(age.years, 26);
  assert.equal(age.months, 0);
  assert.equal(age.days, 28);
});

// ─── Test 11: Different month lengths (April = 30 days) ──────────────────────

test('11. Different month lengths: DOB 2000-04-30 as of 2026-05-31 → 26 Years 1 Month 1 Day', () => {
  // months = May(5) - Apr(4) = 1, days = 31 - 30 = 1
  const age = calculateCompletedAge('2000-04-30', '2026-05-31');
  assert.equal(age.years, 26);
  assert.equal(age.months, 1);
  assert.equal(age.days, 1);
});

// ─── Test 12: Total days — non-leap vs leap year boundary ────────────────────

test('12. Total days: 365 for a non-leap year, 366 for a leap year', () => {
  // 2025 is NOT a leap year
  const regularYear = computeTotalDays('2025-01-01', '2026-01-01');
  assert.equal(regularYear, 365, 'Non-leap year should be 365 days');

  // 2024 IS a leap year
  const leapYear = computeTotalDays('2024-01-01', '2025-01-01');
  assert.equal(leapYear, 366, 'Leap year 2024 should be 366 days');

  // Cross-check with age engine: single year span
  const crossCheck = calculateCompletedAge('2025-01-01', '2026-01-01');
  assert.equal(crossCheck.years, 1);
  assert.equal(crossCheck.months, 0);
  assert.equal(crossCheck.days, 0);
});
