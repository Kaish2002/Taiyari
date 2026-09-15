// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCompletedAge,
  evaluateAgeEligibility,
  parseAgeRelaxationRules,
  resolveOfficialCutoffDate,
  parseDateParts,
  isLeapYear,
  getDaysInMonth,
  formatAgeDifference,
} from '../ageEligibility.ts';

// 1. Exact minimum age
test('1. Exact minimum age: Candidate exactly 18 Years 0 Months 0 Days is eligible', () => {
  const cutoff = '2026-09-21';
  const dob = '2008-09-21';
  const age = calculateCompletedAge(dob, cutoff);
  assert.equal(age.years, 18);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
  assert.equal(age.formattedAge, '18 Years, 0 Months, 0 Days');

  const evalResult = evaluateAgeEligibility({
    dob,
    asOnDate: cutoff,
    minAge: 18,
    baseMaxAge: 40,
  });

  assert.equal(evalResult.isValid, true);
  assert.equal(evalResult.isEligible, true);
  assert.equal(evalResult.status, 'eligible');
  assert.equal(evalResult.statusTitle, '✓ Age Eligible');
});

// 2. One day below minimum age
test('2. One day below minimum age: Candidate born 1 day later (17y 11m 30d) is not eligible', () => {
  const cutoff = '2026-09-21';
  const dob = '2008-09-22';
  const age = calculateCompletedAge(dob, cutoff);
  assert.equal(age.years, 17);
  assert.equal(age.months, 11);
  assert.equal(age.days, 30); // August has 31 days, 31 - 22 + 21 = 30

  const evalResult = evaluateAgeEligibility({
    dob,
    asOnDate: cutoff,
    minAge: 18,
    baseMaxAge: 40,
  });

  assert.equal(evalResult.isValid, true);
  assert.equal(evalResult.isEligible, false);
  assert.equal(evalResult.status, 'underage');
  assert.equal(evalResult.statusTitle, '✕ Age Not Eligible');
  assert.match(evalResult.message, /below the minimum age requirement of 18 years/);
});

// 3. Exact maximum age
test('3. Exact maximum age: Candidate exactly 40 Years 0 Months 0 Days is eligible', () => {
  const cutoff = '2026-09-21';
  const dob = '1986-09-21';
  const age = calculateCompletedAge(dob, cutoff);
  assert.equal(age.years, 40);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);

  const evalResult = evaluateAgeEligibility({
    dob,
    asOnDate: cutoff,
    minAge: 18,
    baseMaxAge: 40,
  });

  assert.equal(evalResult.isValid, true);
  assert.equal(evalResult.isEligible, true);
  assert.equal(evalResult.status, 'eligible');
  assert.equal(evalResult.statusTitle, '✓ Age Eligible');
});

// 4. One day above maximum age
test('4. One day above maximum age: Candidate 40 Years 0 Months 1 Day is not eligible', () => {
  const cutoff = '2026-09-21';
  const dob = '1986-09-20';
  const age = calculateCompletedAge(dob, cutoff);
  assert.equal(age.years, 40);
  assert.equal(age.months, 0);
  assert.equal(age.days, 1);

  const evalResult = evaluateAgeEligibility({
    dob,
    asOnDate: cutoff,
    minAge: 18,
    baseMaxAge: 40,
  });

  assert.equal(evalResult.isValid, true);
  assert.equal(evalResult.isEligible, false);
  assert.equal(evalResult.status, 'overage');
  assert.equal(evalResult.statusTitle, '✕ Age Not Eligible');
  assert.match(evalResult.message, /exceed the maximum permitted age by approximately 1 Day/);
});

// 5. Category relaxation
test('5. Category relaxation: OBC candidate aged 41y 2m is eligible with +3 Years relaxation', () => {
  const cutoff = '2026-09-21';
  const dob = '1985-07-21'; // 41 Years, 2 Months, 0 Days
  const age = calculateCompletedAge(dob, cutoff);
  assert.equal(age.years, 41);
  assert.equal(age.months, 2);
  assert.equal(age.days, 0);

  const evalResult = evaluateAgeEligibility({
    dob,
    asOnDate: cutoff,
    minAge: 18,
    baseMaxAge: 40,
    selectedCategory: 'OBC',
    relaxationYears: 3,
  });

  assert.equal(evalResult.isValid, true);
  assert.equal(evalResult.isEligible, true);
  assert.equal(evalResult.effectiveMaxAge, 43);
  assert.equal(evalResult.status, 'eligible');
  assert.equal(evalResult.statusTitle, '✓ Age Eligible');
});

// 6. No relaxation (UR) for overage candidate
test('6. No relaxation: General candidate aged 41y 2m exceeds base max age 40 and is not eligible', () => {
  const cutoff = '2026-09-21';
  const dob = '1985-07-21';

  const evalResult = evaluateAgeEligibility({
    dob,
    asOnDate: cutoff,
    minAge: 18,
    baseMaxAge: 40,
    selectedCategory: 'General / UR',
    relaxationYears: 0,
  });

  assert.equal(evalResult.isValid, true);
  assert.equal(evalResult.isEligible, false);
  assert.equal(evalResult.status, 'overage');
  assert.equal(evalResult.effectiveMaxAge, 40);
  assert.match(evalResult.message, /exceed the maximum permitted age by approximately 1 Year, 2 Months/);
});

// 7. Leap-year DOB on leap-year reference date
test('7. Leap-year DOB: Candidate born on 2004-02-29 evaluated on 2024-02-29 (20y 0m 0d)', () => {
  const dob = '2004-02-29';
  const cutoff = '2024-02-29';
  const age = calculateCompletedAge(dob, cutoff);
  assert.equal(age.years, 20);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
  assert.equal(age.formattedAge, '20 Years, 0 Months, 0 Days');
});

// 8. February 29 DOB in non-leap year
test('8. February 29 DOB in non-leap year: 2000-02-29 on 2026-02-28 (25y 11m 30d) vs 2026-03-01 (26y 0m 0d)', () => {
  const dob = '2000-02-29';

  // On 28 Feb 2026 (non-leap year, day before turning 26)
  const ageBefore = calculateCompletedAge(dob, '2026-02-28');
  assert.equal(ageBefore.years, 25);
  assert.equal(ageBefore.months, 11);
  assert.equal(ageBefore.days, 30); // Borrow from Jan (31 days): 28 - 29 + 31 = 30

  // On 01 Mar 2026 (completed full 26 years)
  const ageAfter = calculateCompletedAge(dob, '2026-03-01');
  assert.equal(ageAfter.years, 26);
  assert.equal(ageAfter.months, 0);
  assert.equal(ageAfter.days, 0); // Borrow from Feb (28 days): 1 - 29 + 28 = 0
});

// 9. Different month lengths and day borrow logic
test('9. Different month lengths: Correctly borrows from preceding month', () => {
  // Example from prompt: DOB 15/05/1998, As On 15/09/2026 -> 28 Years, 4 Months, 0 Days
  const promptExample = calculateCompletedAge('1998-05-15', '2026-09-15');
  assert.equal(promptExample.years, 28);
  assert.equal(promptExample.months, 4);
  assert.equal(promptExample.days, 0);
  assert.equal(promptExample.formattedAge, '28 Years, 4 Months, 0 Days');

  // DOB 25/05/1998, As On 15/09/2026: August has 31 days -> borrow 31 days -> 28y 3m 21d
  const borrowExample = calculateCompletedAge('1998-05-25', '2026-09-15');
  assert.equal(borrowExample.years, 28);
  assert.equal(borrowExample.months, 3);
  assert.equal(borrowExample.days, 21);
});

// 10. Exact cutoff date
test('10. Exact cutoff date: DOB equal to cutoff date yields 0 Years, 0 Months, 0 Days', () => {
  const date = '2026-09-21';
  const age = calculateCompletedAge(date, date);
  assert.equal(age.years, 0);
  assert.equal(age.months, 0);
  assert.equal(age.days, 0);
  assert.equal(age.isExactCutoff, true);

  const evalResult = evaluateAgeEligibility({
    dob: date,
    asOnDate: date,
    minAge: 18,
    baseMaxAge: 40,
  });
  assert.equal(evalResult.isValid, true);
  assert.equal(evalResult.isEligible, false);
  assert.equal(evalResult.status, 'underage');
});

// 11. Invalid DOB
test('11. Invalid DOB: Handles malformed strings, impossible dates (31 Feb), and empty strings gracefully', () => {
  // Empty DOB
  const emptyRes = evaluateAgeEligibility({
    dob: '',
    asOnDate: '2026-09-21',
    minAge: 18,
    baseMaxAge: 40,
  });
  assert.equal(emptyRes.isValid, false);
  assert.equal(emptyRes.status, 'invalid');
  assert.match(emptyRes.message, /Please enter your date of birth/);

  // Impossible date (31 Feb)
  const impossibleRes = evaluateAgeEligibility({
    dob: '2000-02-31',
    asOnDate: '2026-09-21',
    minAge: 18,
    baseMaxAge: 40,
  });
  assert.equal(impossibleRes.isValid, false);
  assert.equal(impossibleRes.status, 'invalid');
  assert.match(impossibleRes.message, /not a valid calendar date/);

  // Malformed string
  const malformedRes = evaluateAgeEligibility({
    dob: 'not-a-date',
    asOnDate: '2026-09-21',
    minAge: 18,
    baseMaxAge: 40,
  });
  assert.equal(malformedRes.isValid, false);
  assert.equal(malformedRes.status, 'invalid');
});

// 12. Future DOB
test('12. Future DOB: DOB after reference date is safely rejected', () => {
  const futureRes = evaluateAgeEligibility({
    dob: '2027-01-01',
    asOnDate: '2026-09-21',
    minAge: 18,
    baseMaxAge: 40,
  });
  assert.equal(futureRes.isValid, false);
  assert.equal(futureRes.status, 'invalid');
  assert.match(futureRes.message, /cannot be in the future/);
});

// 13. Missing age reference date
test('13. Missing age reference date: Falls back transparently without fabricating a fake official date', () => {
  const resolved = resolveOfficialCutoffDate({
    ageAsOnDate: null,
    ageRelaxation: 'SC/ST: 5 Years',
    eligibility: 'Graduation in any discipline.',
  });

  assert.equal(resolved.isOfficial, false);
  assert.match(resolved.sourceLabel, /Official cutoff date not specified/);
});

// 14. Multi-tier Cutoff Date Resolution
test('14. Multi-tier Cutoff Date Resolution: Priority resolution (explicit > text date > closing date > fallback)', () => {
  // Tier 1: Explicit DB field
  const r1 = resolveOfficialCutoffDate({
    ageAsOnDate: '2026-09-21',
    eligibility: 'As on 01-01-2026',
  });
  assert.equal(r1.cutoffDate, '2026-09-21');
  assert.equal(r1.isOfficial, true);
  assert.equal(r1.sourceLabel, 'Official Notification Reference Date');

  // Tier 2: Extracted from text (e.g. IBPS RRB Officer: "Age is reckoned as on 01-09-2026")
  const r2 = resolveOfficialCutoffDate({
    ageRelaxation: 'Age is reckoned as on 01-09-2026; Officer Scale-I candidates',
  });
  assert.equal(r2.cutoffDate, '2026-09-01');
  assert.equal(r2.isOfficial, true);

  // Tier 3: Explicit text "as on last date of submission of application"
  const r3 = resolveOfficialCutoffDate({
    eligibility: 'Candidates must be 18-40 years as on last date of submission of application.',
    applicationLastDate: '2026-09-21',
  });
  assert.equal(r3.cutoffDate, '2026-09-21');
  assert.equal(r3.isOfficial, true);
  assert.match(r3.sourceLabel, /Application Closing Date/);
});

// 15. Relaxation Parser
test('15. Relaxation Parser: Accurately parses multiple delimiter types and standardizes category names', () => {
  // Standard India Post GDS style:
  const text1 = 'SC/ST: 5 Years, OBC: 3 Years, PwD: 10 Years';
  const rules1 = parseAgeRelaxationRules(text1);
  assert.equal(rules1.length, 4); // UR + SC/ST + OBC + PwD
  assert.equal(rules1[0].category, 'General / UR (Unreserved)');
  assert.equal(rules1[0].years, 0);
  assert.equal(rules1[1].category, 'SC / ST');
  assert.equal(rules1[1].years, 5);
  assert.equal(rules1[2].category, 'OBC (Non-Creamy Layer)');
  assert.equal(rules1[2].years, 3);
  assert.equal(rules1[3].category, 'PwD / PwBD');
  assert.equal(rules1[3].years, 10);

  // Pipe delimited with Ex-Servicemen:
  const text2 = 'SC/ST: 5 years | OBC (Non-Creamy Layer): 3 years | PwBD: 10 years | Ex-Servicemen: 5 years';
  const rules2 = parseAgeRelaxationRules(text2);
  assert.equal(rules2.length, 5);
  assert.equal(rules2[4].category, 'Ex-Servicemen');
  assert.equal(rules2[4].years, 5);

  // Null / empty text returns standard General / UR
  const emptyRules = parseAgeRelaxationRules(null);
  assert.equal(emptyRules.length, 1);
  assert.equal(emptyRules[0].category, 'General / UR (Unreserved)');
  assert.equal(emptyRules[0].years, 0);
});

// 16. Format difference utility
test('16. formatAgeDifference formats excess duration properly', () => {
  assert.equal(formatAgeDifference(2, 6, 12), '2 Years, 6 Months, 12 Days');
  assert.equal(formatAgeDifference(1, 0, 0), '1 Year');
  assert.equal(formatAgeDifference(0, 3, 0), '3 Months');
  assert.equal(formatAgeDifference(0, 0, 1), '1 Day');
  assert.equal(formatAgeDifference(0, 0, 5), '5 Days');
});

// 17. India Post GDS Recruitment 2026 specific end-to-end evaluation
test('17. India Post GDS 2026: Official cutoff 2026-09-21, 18-40 range, and category relaxations', () => {
  const gdsConfig = {
    minAge: 18,
    maxAge: 40,
    ageAsOnDate: '2026-09-21',
    ageRelaxation: 'SC/ST: 5 Years, OBC: 3 Years, PwD: 10 Years',
  };

  const cutoff = resolveOfficialCutoffDate(gdsConfig);
  assert.equal(cutoff.cutoffDate, '2026-09-21');
  assert.equal(cutoff.isOfficial, true);

  const rules = parseAgeRelaxationRules(gdsConfig.ageRelaxation);
  const obcRule = rules.find((r) => r.category.includes('OBC'));
  const scstRule = rules.find((r) => r.category.includes('SC / ST'));
  const pwdRule = rules.find((r) => r.category.includes('PwD'));
  assert.equal(obcRule?.years, 3);
  assert.equal(scstRule?.years, 5);
  assert.equal(pwdRule?.years, 10);

  // Eligible General DOB: 15/05/1998
  const eligibleRes = evaluateAgeEligibility({
    dob: '1998-05-15',
    asOnDate: cutoff.cutoffDate,
    minAge: gdsConfig.minAge,
    baseMaxAge: gdsConfig.maxAge,
    selectedCategory: 'General / UR (Unreserved)',
    relaxationYears: 0,
  });
  assert.equal(eligibleRes.isValid, true);
  assert.equal(eligibleRes.isEligible, true);
  assert.equal(eligibleRes.calculatedAge?.years, 28);
  assert.equal(eligibleRes.calculatedAge?.months, 4);
  assert.equal(eligibleRes.calculatedAge?.days, 6);

  // Overage General DOB: 15/05/1984 (42y 4m 6d) -> Ineligible as UR
  const overageUrRes = evaluateAgeEligibility({
    dob: '1984-05-15',
    asOnDate: cutoff.cutoffDate,
    minAge: gdsConfig.minAge,
    baseMaxAge: gdsConfig.maxAge,
    selectedCategory: 'General / UR (Unreserved)',
    relaxationYears: 0,
  });
  assert.equal(overageUrRes.isEligible, false);
  assert.equal(overageUrRes.status, 'overage');
  assert.match(overageUrRes.message, /exceed the maximum permitted age by approximately 2 Years, 4 Months, 6 Days/);

  // Same DOB 15/05/1984 under OBC (+3 Years -> max 43) -> Eligible!
  const obcRes = evaluateAgeEligibility({
    dob: '1984-05-15',
    asOnDate: cutoff.cutoffDate,
    minAge: gdsConfig.minAge,
    baseMaxAge: gdsConfig.maxAge,
    selectedCategory: obcRule!.category,
    relaxationYears: obcRule!.years,
  });
  assert.equal(obcRes.isEligible, true);
  assert.equal(obcRes.effectiveMaxAge, 43);
  assert.equal(obcRes.status, 'eligible');

  // Underage DOB: 15/05/2010 (16 years old) -> Underage
  const underageRes = evaluateAgeEligibility({
    dob: '2010-05-15',
    asOnDate: cutoff.cutoffDate,
    minAge: gdsConfig.minAge,
    baseMaxAge: gdsConfig.maxAge,
  });
  assert.equal(underageRes.isEligible, false);
  assert.equal(underageRes.status, 'underage');
  assert.match(underageRes.message, /below the minimum age requirement of 18 years/);
});

// 18. UPSC Civil Services Examination 2026 verification
test('18. UPSC CSE 2026: Cutoff 01-08-2026, 21-32 range, with OBC (+3) and PwBD (+10) relaxations', () => {
  const upscCutoff = '2026-08-01';

  // Candidate born 01-08-2005 is exactly 21 Years 0 Months 0 Days on 01-08-2026 -> Eligible
  const exact21 = evaluateAgeEligibility({
    dob: '2005-08-01',
    asOnDate: upscCutoff,
    minAge: 21,
    baseMaxAge: 32,
  });
  assert.equal(exact21.isEligible, true);
  assert.equal(exact21.calculatedAge?.years, 21);
  assert.equal(exact21.calculatedAge?.days, 0);

  // Candidate born 02-08-2005 (1 day younger) is 20y 11m 30d -> Underage
  const young20 = evaluateAgeEligibility({
    dob: '2005-08-02',
    asOnDate: upscCutoff,
    minAge: 21,
    baseMaxAge: 32,
  });
  assert.equal(young20.isEligible, false);
  assert.equal(young20.status, 'underage');

  // Candidate born 01-08-1994 is exactly 32 Years 0 Months 0 Days on 01-08-2026 -> Eligible
  const exact32 = evaluateAgeEligibility({
    dob: '1994-08-01',
    asOnDate: upscCutoff,
    minAge: 21,
    baseMaxAge: 32,
  });
  assert.equal(exact32.isEligible, true);

  // Candidate born 31-07-1994 is 32 Years 0 Months 1 Day -> Ineligible for General
  const over32 = evaluateAgeEligibility({
    dob: '1994-07-31',
    asOnDate: upscCutoff,
    minAge: 21,
    baseMaxAge: 32,
    relaxationYears: 0,
  });
  assert.equal(over32.isEligible, false);

  // With OBC (+3 -> max 35): candidate born 31-07-1994 is eligible
  const obc32 = evaluateAgeEligibility({
    dob: '1994-07-31',
    asOnDate: upscCutoff,
    minAge: 21,
    baseMaxAge: 32,
    selectedCategory: 'OBC-NCL',
    relaxationYears: 3,
  });
  assert.equal(obc32.isEligible, true);
  assert.equal(obc32.effectiveMaxAge, 35);
});
