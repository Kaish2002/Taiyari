// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLiveFormJson, SUPPORTED_SCHEMA_VERSION } from '../../live-forms/liveFormSchema.ts';
import type { ValidationResult, ValidationIssue } from '../../live-forms/liveFormSchema.ts';
import { normalizeLiveFormJson } from '../../live-forms/liveFormNormalizer.ts';
import type { NormalizedFormState } from '../../live-forms/liveFormNormalizer.ts';
import { generateLiveFormTemplateJson } from '../../live-forms/templateGenerator.ts';

test('1. Valid complete JSON import passes validation and returns summary', () => {
  const templateJson = generateLiveFormTemplateJson();
  const res = validateLiveFormJson(templateJson);

  assert.equal(res.valid, true);
  assert.equal(res.canImport, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.summary.importedSections.includes('Overview'), true);
  assert.equal(res.summary.importedSections.includes('Cutoff Trends'), true);
  assert.equal(res.summary.importedSections.includes('Official Documents'), true);
  assert.equal(res.summary.importedSections.includes('Lifecycle'), true);
  assert.equal(res.summary.importedSections.includes('Quiz Config'), true);
  assert.equal(res.summary.cutoffEntriesCount > 0, true);
});

test('2. Valid overview-only partial JSON validates and normalizes correctly', () => {
  const overviewOnly = {
    schemaVersion: '1.0',
    form: {
      title: 'SSC CGL 2026 Recruitment',
      organization: 'Staff Selection Commission',
      category: 'SSC',
      vacancies: '14,000 Posts',
      applicationStartDate: '2026-09-01',
      applicationLastDate: '2026-10-15',
      officialApplicationUrl: 'https://ssc.gov.in',
      eligibilitySummary: 'Bachelor Degree in any stream',
      feeStructure: 'Gen/OBC: ₹100',
    },
  };

  const res = validateLiveFormJson(overviewOnly);
  assert.equal(res.canImport, true);
  assert.equal(res.errors.length, 0);
  assert.equal(res.summary.importedSections.length, 1);
  assert.equal(res.summary.importedSections[0], 'Overview');

  const normalized = normalizeLiveFormJson(overviewOnly);
  assert.equal(normalized.title, 'SSC CGL 2026 Recruitment');
  assert.equal(normalized.organization, 'Staff Selection Commission');
  assert.equal(normalized.category, 'SSC');
  assert.equal(normalized.cutoffDatasets, undefined);
  assert.equal(normalized.documents, undefined);
});

test('3. Valid cutoff-only partial JSON imports cutoffs without clearing overview', () => {
  const cutoffOnly = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          datasetTitle: 'IBPS PO 2025 Cutoffs',
          stage: 'Prelims',
          maxMarks: 100,
          entries: [
            { year: 2025, category: 'UR', cutoffValue: 54.25 },
            { year: 2025, category: 'OBC', cutoffValue: 54.25 },
            { year: 2025, category: 'SC', cutoffValue: 48.0 },
          ],
        },
      ],
    },
  };

  const res = validateLiveFormJson(cutoffOnly);
  assert.equal(res.canImport, true);
  assert.equal(res.summary.importedSections.includes('Cutoff Trends'), true);
  assert.equal(res.summary.cutoffEntriesCount, 3);

  const normalized = normalizeLiveFormJson(cutoffOnly);
  assert.equal(normalized.title, undefined);
  assert.equal(normalized.cutoffDatasets?.length, 1);
  assert.equal(normalized.cutoffDatasets[0].records.length, 3);
});

test('4. Valid docs-only partial JSON imports official documents cleanly', () => {
  const docsOnly = {
    schemaVersion: '1.0',
    form: {
      officialDocuments: [
        {
          title: 'Official Notification PDF',
          documentType: 'Official Notification',
          url: 'https://example.gov.in/notification.pdf',
        },
      ],
    },
  };

  const res = validateLiveFormJson(docsOnly);
  assert.equal(res.canImport, true);
  assert.equal(res.summary.importedSections.includes('Official Documents'), true);
  assert.equal(res.summary.documentsCount, 1);

  const normalized = normalizeLiveFormJson(docsOnly);
  assert.equal(normalized.documents?.length, 1);
  assert.equal(normalized.documents[0].title, 'Official Notification PDF');
});

test('5. Non-object or empty payload returns validation error', () => {
  const resNull = validateLiveFormJson(null);
  assert.equal(resNull.canImport, false);
  assert.equal(resNull.errors.length > 0, true);

  const resArray = validateLiveFormJson([]);
  assert.equal(resArray.canImport, false);
});

test('6. Missing required overview fields (title/org) returns errors', () => {
  const invalidOverview = {
    schemaVersion: '1.0',
    form: {
      category: 'SSC',
      applicationStartDate: '2026-09-01',
    },
  };

  const res = validateLiveFormJson(invalidOverview);
  assert.equal(res.canImport, false);
  assert.equal(res.errors.some((e) => e.message.includes('"title" is required')), true);
  assert.equal(res.errors.some((e) => e.message.includes('"organization" is required')), true);
});

test('7. Invalid date format in Overview is rejected with error', () => {
  const badDatePayload = {
    schemaVersion: '1.0',
    form: {
      title: 'UPSC CSE 2026',
      organization: 'UPSC',
      applicationStartDate: '13-09-2026', // invalid ISO format
    },
  };

  const res = validateLiveFormJson(badDatePayload);
  assert.equal(res.canImport, false);
  assert.equal(res.errors.some((e) => e.message.includes('YYYY-MM-DD format')), true);
});

test('8. Malformed URL in Overview triggers error', () => {
  const badUrlPayload = {
    schemaVersion: '1.0',
    form: {
      title: 'UPSC CSE 2026',
      organization: 'UPSC',
      officialApplicationUrl: 'ftp://invalid-protocol.com',
    },
  };

  const res = validateLiveFormJson(badUrlPayload);
  assert.equal(res.canImport, false);
  assert.equal(res.errors.some((e) => e.message.includes('valid HTTP/HTTPS URL')), true);
});

test('9. Non-numeric cutoffValue triggers critical error', () => {
  const badCutoffPayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          datasetTitle: 'RRB JE Cutoffs',
          entries: [
            { year: 2025, category: 'UR', cutoffValue: 'seventy-eight' }, // invalid string
          ],
        },
      ],
    },
  };

  const res = validateLiveFormJson(badCutoffPayload);
  assert.equal(res.canImport, false);
  assert.equal(res.errors.some((e) => e.message.includes('"cutoffValue" must be a number')), true);
});

test('10. Duplicate cutoff record keys trigger warning notice', () => {
  const dupCutoffPayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          datasetTitle: 'RRB JE Cutoffs',
          entries: [
            { year: 2025, zone: 'Allahabad', discipline: 'Civil', category: 'UR', cutoffValue: 78.45 },
            { year: 2025, zone: 'Allahabad', discipline: 'Civil', category: 'UR', cutoffValue: 79.1 }, // duplicate
          ],
        },
      ],
    },
  };

  const res = validateLiveFormJson(dupCutoffPayload);
  assert.equal(res.canImport, true); // import is allowed, but warning flagged
  assert.equal(res.warnings.some((w) => w.message.includes('Duplicate entry detected')), true);
});

test('11. Importer handles large cutoff dataset (1000+ entries) efficiently', () => {
  const largeEntries = [];
  const categories = ['UR', 'OBC', 'EWS', 'SC', 'ST'];
  const zones = ['Allahabad', 'Mumbai', 'Kolkata', 'Chennai', 'Delhi', 'Patna', 'Ranchi', 'Bhopal', 'Chandigarh', 'Ahmedabad'];
  const disciplines = ['Civil', 'Electrical', 'Mechanical', 'Electronics', 'Computer Science'];

  let count = 0;
  for (let year = 2021; year <= 2025; year++) {
    for (const zone of zones) {
      for (const disc of disciplines) {
        for (const cat of categories) {
          count++;
          largeEntries.push({
            year,
            zone,
            discipline: disc,
            category: cat,
            cutoffValue: 50 + (count % 40),
          });
        }
      }
    }
  }

  const largePayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          datasetTitle: 'Massive Multi-Year RRB JE Cutoff Matrix',
          stage: 'CBT 1',
          maxMarks: 100,
          entries: largeEntries,
        },
      ],
    },
  };

  const startMs = Date.now();
  const res = validateLiveFormJson(largePayload);
  const durationMs = Date.now() - startMs;

  assert.equal(res.canImport, true);
  assert.equal(res.summary.cutoffEntriesCount, 1250);
  assert.equal(durationMs < 500, true); // Performance check: validation finishes under 500ms
});

test('12. Unknown schema version triggers warning notice', () => {
  const unknownVersionPayload = {
    schemaVersion: '99.0',
    form: {
      title: 'Test Form',
      organization: 'Test Org',
    },
  };

  const res = validateLiveFormJson(unknownVersionPayload);
  assert.equal(res.canImport, true);
  assert.equal(res.warnings.some((w) => w.message.includes('Unknown schemaVersion "99.0"')), true);
});

test('13. AI JSON compatibility handles numeric strings, nulls, unicode, and ₹ symbols', () => {
  const aiGeneratedPayload = {
    schemaVersion: '1.0',
    ai_metadata: { confidence: 0.99, model: 'gemini-3.6-flash' }, // extra property
    form: {
      title: 'RRB JE Recruitment 2026 (नियुक्ति)',
      organization: 'Railway Recruitment Boards',
      category: 'Railways',
      minAge: '18', // numeric string
      maxAge: '33', // numeric string
      applicationStartDate: '2026-09-13',
      applicationLastDate: '2026-10-25',
      officialApplicationUrl: 'https://rrbapply.gov.in',
      feeStructure: 'General: ₹500 | SC/ST: ₹250',
      description: null, // null optional value
      cutoffDatasets: [
        {
          datasetTitle: 'CBT 1 Cutoffs',
          entries: [
            { year: '2025', category: 'UR', cutoffValue: '78.45' }, // numeric strings
          ],
        },
      ],
    },
  };

  const res = validateLiveFormJson(aiGeneratedPayload);
  assert.equal(res.canImport, true);
  assert.equal(res.errors.length, 0);

  const normalized = normalizeLiveFormJson(aiGeneratedPayload);
  assert.equal(normalized.minAge, 18);
  assert.equal(normalized.maxAge, 33);
  assert.equal(normalized.cutoffDatasets?.[0].records[0].year, 2025);
  assert.equal(normalized.cutoffDatasets?.[0].records[0].cutoff_value, 78.45);
});

test('14. Date string YYYY-MM-DD remains immutable without timezone shifts', () => {
  const payload = {
    schemaVersion: '1.0',
    form: {
      title: 'Date Test Form',
      organization: 'Test Org',
      applicationStartDate: '2026-10-03',
      applicationLastDate: '2026-11-15',
    },
  };

  const normalized = normalizeLiveFormJson(payload);
  assert.equal(normalized.applicationStartDate, '2026-10-03');
  assert.equal(normalized.applicationLastDate, '2026-11-15');
});

test('15. feePaymentLastDate in JSON overview normalizes independently from applicationLastDate', () => {
  const payload = {
    schemaVersion: '1.0',
    form: {
      title: 'SSC CHSL 2026',
      organization: 'Staff Selection Commission',
      applicationStartDate: '2026-09-07',
      applicationLastDate: '2026-10-07',
      feePaymentLastDate: '2026-10-08',
    },
  };

  const res = validateLiveFormJson(payload);
  assert.equal(res.canImport, true);
  assert.equal(res.errors.length, 0);

  const normalized = normalizeLiveFormJson(payload);
  assert.equal(normalized.applicationStartDate, '2026-09-07');
  assert.equal(normalized.applicationLastDate, '2026-10-07');
  assert.equal(normalized.feePaymentLastDate, '2026-10-08');
  assert.notEqual(normalized.applicationLastDate, normalized.feePaymentLastDate);
});

test('16. Lifecycle event "Online Fee Payment Last Date" automatically extracts feePaymentLastDate without overwriting applicationLastDate', () => {
  const payload = {
    schemaVersion: '1.0',
    form: {
      title: 'SSC CHSL 2026 with Timeline',
      organization: 'Staff Selection Commission',
      applicationStartDate: '2026-09-07',
      applicationLastDate: '2026-10-07',
      lifecycle: [
        { stage: 'Online Application Starts', date: '2026-09-07' },
        { stage: 'Application Last Date', date: '2026-10-07' },
        { stage: 'Online Fee Payment Last Date', date: '2026-10-08' },
        { stage: 'Application Correction Window', date: '2026-10-14' },
      ],
    },
  };

  const normalized = normalizeLiveFormJson(payload);
  assert.equal(normalized.applicationStartDate, '2026-09-07');
  assert.equal(normalized.applicationLastDate, '2026-10-07');
  assert.equal(normalized.feePaymentLastDate, '2026-10-08');
});

test('17. Scenario A: Complete Live Form JSON with no cutoff dataset imports cleanly', () => {
  const payload = {
    schemaVersion: '1.0',
    form: {
      title: 'UPSC Civil Services Examination 2026',
      slug: 'upsc-civil-services-examination-2026',
      organization: 'Union Public Service Commission',
      category: 'UPSC',
      vacancies: '1056',
      applicationStartDate: '2026-02-14',
      applicationLastDate: '2026-03-05',
      feePaymentLastDate: '2026-03-05',
      officialWebsite: 'https://upsc.gov.in',
      officialApplicationUrl: 'https://upsconline.nic.in',
      eligibility: 'Graduate degree in any discipline from a recognized university.',
      education: 'Bachelor Degree',
      age: '21-32 years',
      fee: '₹100 for Gen/OBC; Female/SC/ST/PwBD Exempted',
      selection: 'Prelims, Mains, and Personality Test (Interview)',
      examPattern: 'Prelims (Objective), Mains (Written), Interview',
      status: 'published',
      featured: true,
    },
  };

  const valRes = validateLiveFormJson(payload);
  assert.equal(valRes.canImport, true);
  assert.equal(valRes.errors.length, 0);
  assert.equal(valRes.summary.importedSections.includes('Overview'), true);
  assert.equal(valRes.summary.importedSections.includes('Cutoff Trends'), false);
  assert.equal(valRes.summary.cutoffDatasetsCount, 0);

  const normalized = normalizeLiveFormJson(payload);
  assert.equal(normalized.title, 'UPSC Civil Services Examination 2026');
  assert.equal(normalized.cutoffDatasets, undefined);
  assert.equal(normalized.educationalQualification, 'Bachelor Degree');
  assert.equal(normalized.minAge, 21);
  assert.equal(normalized.maxAge, 32);
});

test('18. Scenario B: Complete Live Form JSON with one cutoff dataset validates and normalizes', () => {
  const payload = {
    schemaVersion: '1.0',
    form: {
      title: 'SBI PO Recruitment 2025',
      organization: 'State Bank of India',
      category: 'Banking',
      applicationStartDate: '2025-09-01',
      applicationLastDate: '2025-09-25',
      cutoffDatasets: [
        {
          datasetTitle: 'SBI PO Prelims Cutoff',
          stage: 'Prelims',
          maxMarks: 100,
          cutoffScoreType: 'Normalized Marks',
          sourceName: 'State Bank of India Official Notice',
          sourceUrl: 'https://sbi.co.in/web/careers',
          is_verified: true,
          verified_date: '2025-10-15',
          records: [
            { year: 2025, category: 'UR', cutoff_value: 58.75 },
            { year: 2025, category: 'OBC', cutoff_value: 55.25 },
            { year: 2025, category: 'EWS', cutoff_value: 54.0 },
            { year: 2025, category: 'SC', cutoff_value: 50.5 },
            { year: 2025, category: 'ST', cutoff_value: 47.25 },
          ],
        },
      ],
    },
  };

  const valRes = validateLiveFormJson(payload);
  assert.equal(valRes.canImport, true);
  assert.equal(valRes.errors.length, 0);
  assert.equal(valRes.summary.cutoffDatasetsCount, 1);
  assert.equal(valRes.summary.cutoffEntriesCount, 5);

  const normalized = normalizeLiveFormJson(payload);
  assert.equal(normalized.cutoffDatasets?.length, 1);
  assert.equal(normalized.cutoffDatasets![0].title, 'SBI PO Prelims Cutoff');
  assert.equal(normalized.cutoffDatasets![0].records.length, 5);
  assert.equal(normalized.cutoffDatasets![0].is_verified, true);
});

test('19. Scenario C: Multiple cutoff datasets (List-I LDC/JSA and List-II DEO)', () => {
  const payload = {
    schemaVersion: '1.0',
    form: {
      title: 'SSC CHSL 2026 Examination',
      organization: 'Staff Selection Commission',
      cutoffDatasets: [
        {
          datasetTitle: 'List-I: LDC/JSA/Clerk-Cum-Typist Tier-I Cutoffs',
          stage: 'Tier-I CBT',
          maxMarks: 200,
          sourceName: 'Staff Selection Commission Official Result',
          sourceUrl: 'https://ssc.gov.in/results',
          is_verified: true,
          verified_date: '2026-02-27',
          records: [
            { year: 2025, category: 'UR', cutoff_value: 144.25858 },
            { year: 2025, category: 'OBC', cutoff_value: 143.83055 },
          ],
        },
        {
          datasetTitle: 'List-II: Data Entry Operator (DEO) Tier-I Cutoffs',
          stage: 'Tier-I CBT',
          maxMarks: 200,
          sourceName: 'Staff Selection Commission Official Result',
          sourceUrl: 'https://ssc.gov.in/results',
          is_verified: true,
          verified_date: '2026-02-27',
          records: [
            { year: 2025, category: 'UR', cutoff_value: 162.51820 },
            { year: 2025, category: 'OBC', cutoff_value: 160.10440 },
          ],
        },
      ],
    },
  };

  const valRes = validateLiveFormJson(payload);
  assert.equal(valRes.canImport, true);
  assert.equal(valRes.errors.length, 0);
  assert.equal(valRes.summary.cutoffDatasetsCount, 2);

  const normalized = normalizeLiveFormJson(payload);
  assert.equal(normalized.cutoffDatasets?.length, 2);
  assert.equal(normalized.cutoffDatasets![0].title, 'List-I: LDC/JSA/Clerk-Cum-Typist Tier-I Cutoffs');
  assert.equal(normalized.cutoffDatasets![1].title, 'List-II: Data Entry Operator (DEO) Tier-I Cutoffs');
  assert.equal(normalized.cutoffDatasets![0].records[0].cutoff_value, 144.25858);
  assert.equal(normalized.cutoffDatasets![1].records[0].cutoff_value, 162.51820);
});

test('20. Scenario D: Multi-year cutoff trend spanning 2020 to 2025', () => {
  const years = [2020, 2021, 2022, 2023, 2024, 2025];
  const records = years.map((yr) => ({
    year: yr,
    category: 'UR',
    cutoff_value: 140.0 + (yr - 2020) * 2.5,
  }));

  const payload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'Historical 6-Year Trend',
          records,
        },
      ],
    },
  };

  const valRes = validateLiveFormJson(payload);
  assert.equal(valRes.canImport, true);
  assert.equal(valRes.summary.cutoffEntriesCount, 6);

  const normalized = normalizeLiveFormJson(payload);
  const distinctYears = Array.from(new Set(normalized.cutoffDatasets![0].records.map((r) => r.year)));
  assert.deepEqual(distinctYears.sort(), [2020, 2021, 2022, 2023, 2024, 2025]);
});

test('21. Scenario E: Multi-category completeness across all 10 reservation categories', () => {
  const categories = ['UR', 'OBC', 'EWS', 'SC', 'ST', 'ESM', 'OH', 'HH', 'VH', 'PwBD-Others'];
  const entries = categories.map((cat, idx) => ({
    year: 2025,
    category: cat,
    cutoffValue: 150 - idx * 8.5,
  }));

  const payload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          datasetTitle: 'Comprehensive 10-Category Cutoff',
          entries,
        },
      ],
    },
  };

  const valRes = validateLiveFormJson(payload);
  assert.equal(valRes.canImport, true);
  assert.equal(valRes.summary.cutoffEntriesCount, 10);

  const normalized = normalizeLiveFormJson(payload);
  const dataset = normalized.cutoffDatasets![0];
  categories.forEach((cat) => {
    assert.equal(dataset.available_categories.includes(cat), true);
  });
});

test('22. Scenario F: Exact decimal preservation (e.g. 144.25858 without floating truncation)', () => {
  const exactValues = [
    { cat: 'UR', score: 144.25858 },
    { cat: 'SC', score: 125.40250 },
    { cat: 'ST', score: 115.25399 },
    { cat: 'OBC', score: 143.83055 },
    { cat: 'EWS', score: 141.42492 },
    { cat: 'ESM', score: 68.26439 },
    { cat: 'OH', score: 112.15049 },
    { cat: 'HH', score: 75.38893 },
    { cat: 'VH', score: 82.72930 },
    { cat: 'PwBD-Others', score: 55.33338 },
  ];

  const payload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'Official SSC CHSL 2025 Tier-I High Precision',
          records: exactValues.map((v) => ({
            year: 2025,
            category: v.cat,
            cutoff_value: v.score,
          })),
        },
      ],
    },
  };

  const normalized = normalizeLiveFormJson(payload);
  const dataset = normalized.cutoffDatasets![0];

  exactValues.forEach((item) => {
    const rec = dataset.records.find((r) => r.category === item.cat);
    assert.ok(rec);
    assert.equal(rec.cutoff_value, item.score);
    assert.equal(String(rec.cutoff_value), String(item.score));
  });
});

test('23. Scenario G: Official source provenance metadata preserved intact', () => {
  const payload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'Official CHSL 2025 Tier-I Write-up',
          sourceName: 'Staff Selection Commission (SSC) — CHSLE 2025 Tier-I Result Write-up',
          sourceUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/Results/writeup_27022026.pdf',
          verificationDate: '2026-02-27',
          is_verified: true,
          records: [{ year: 2025, category: 'UR', cutoff_value: 144.25858 }],
        },
      ],
    },
  };

  const valRes = validateLiveFormJson(payload);
  assert.equal(valRes.canImport, true);
  assert.equal(valRes.errors.length, 0);

  const normalized = normalizeLiveFormJson(payload);
  const ds = normalized.cutoffDatasets![0];
  assert.equal(ds.source_name, 'Staff Selection Commission (SSC) — CHSLE 2025 Tier-I Result Write-up');
  assert.equal(ds.source_url, 'https://ssc.gov.in/api/attachment/uploads/masterData/Results/writeup_27022026.pdf');
  assert.equal(ds.verified_date, '2026-02-27');
  assert.equal(ds.is_verified, true);
});

test('24. Scenario H: Strict rejection of invalid cutoff records (negative, missing category, exceeding max marks)', () => {
  // Case 1: Negative cutoff score
  const negativePayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'Negative Test',
          records: [{ year: 2025, category: 'UR', cutoff_value: -15.5 }],
        },
      ],
    },
  };
  const resNeg = validateLiveFormJson(negativePayload);
  assert.equal(resNeg.canImport, false);
  assert.equal(resNeg.errors.some((e) => e.message.includes('cannot be negative (-15.5)')), true);

  // Case 2: Missing category
  const missingCatPayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'Missing Category Test',
          records: [{ year: 2025, cutoff_value: 120.0 } as any],
        },
      ],
    },
  };
  const resMissing = validateLiveFormJson(missingCatPayload);
  assert.equal(resMissing.canImport, false);
  assert.equal(resMissing.errors.some((e) => e.message.includes('"category" is required')), true);

  // Case 3: Score exceeding maxMarks
  const exceedMaxPayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'Exceeding Max Marks',
          maxMarks: 200,
          records: [{ year: 2025, category: 'UR', cutoff_value: 205.5 }],
        },
      ],
    },
  };
  const resExceed = validateLiveFormJson(exceedMaxPayload);
  assert.equal(resExceed.canImport, false);
  assert.equal(resExceed.errors.some((e) => e.message.includes('exceeds maximum marks (200)')), true);
});

test('25. Scenario I: Unverified dataset validation (rejecting is_verified=true when provenance is missing or placeholder)', () => {
  // Case 1: claims is_verified=true but uses placeholder source name
  const placeholderPayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'Fake Verified Dataset',
          is_verified: true,
          sourceName: 'Sample test placeholder seed data',
          sourceUrl: 'https://example.com/cutoffs',
          verifiedDate: '2026-01-01',
          records: [{ year: 2025, category: 'UR', cutoff_value: 120 }],
        },
      ],
    },
  };
  const resPlaceholder = validateLiveFormJson(placeholderPayload);
  assert.equal(resPlaceholder.canImport, false);
  assert.equal(resPlaceholder.errors.some((e) => e.message.includes('Verification integrity check failed')), true);

  // Case 2: claims is_verified=true but has no sourceUrl
  const noUrlPayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'No URL Verified',
          is_verified: true,
          sourceName: 'Official Staff Selection Commission Result',
          sourceUrl: '',
          verifiedDate: '2026-01-01',
          records: [{ year: 2025, category: 'UR', cutoff_value: 120 }],
        },
      ],
    },
  };
  const resNoUrl = validateLiveFormJson(noUrlPayload);
  assert.equal(resNoUrl.canImport, false);
  assert.equal(resNoUrl.errors.some((e) => e.message.includes('Verification integrity check failed')), true);
});

test('26. Scenario J: Rejection of future cutoff examination year (year > 2026)', () => {
  const futurePayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'Future Year Cutoff',
          records: [{ year: 2027, category: 'UR', cutoff_value: 145.0 }],
        },
      ],
    },
  };

  const resFuture = validateLiveFormJson(futurePayload);
  assert.equal(resFuture.canImport, false);
  assert.equal(resFuture.errors.some((e) => e.message.includes('cannot be in the future (maximum allowed: 2026)')), true);
});

test('27. Scenario K: Existing Live Form update safety (partial JSON preserves existing state)', () => {
  // Existing state simulation
  const existingFormState = {
    title: 'SSC CGL 2026',
    organization: 'SSC',
    vacancies: '14,000',
    cutoffDatasets: [
      {
        id: 'ds-existing-1',
        title: 'Tier-I Historical Cutoffs',
        stage: 'Tier-I',
        max_marks: 200,
        cutoff_type: 'Normalized Marks',
        available_categories: ['UR', 'OBC'],
        records: [{ year: 2024, category: 'UR', cutoff_value: 153.25 }],
        is_verified: true,
        is_enabled: true,
      },
    ],
  };

  // Incoming partial JSON that updates overview timeline while preserving existing cutoffs
  const incomingTimelineUpdate = {
    schemaVersion: '1.0',
    form: {
      title: 'SSC CGL 2026',
      organization: 'SSC',
      applicationStartDate: '2026-09-15',
      applicationLastDate: '2026-10-20',
      feePaymentLastDate: '2026-10-21',
    },
  };

  const valRes = validateLiveFormJson(incomingTimelineUpdate);
  assert.equal(valRes.canImport, true);

  const normalized = normalizeLiveFormJson(incomingTimelineUpdate);
  // Important: cutoffDatasets is undefined in partial update
  assert.equal(normalized.cutoffDatasets, undefined);
  assert.equal(normalized.title, 'SSC CGL 2026');
  assert.equal(normalized.applicationStartDate, '2026-09-15');

  // Client merge simulation:
  const mergedState = {
    ...existingFormState,
    ...(normalized.title !== undefined ? { title: normalized.title } : {}),
    ...(normalized.applicationStartDate !== undefined ? { applicationStartDate: normalized.applicationStartDate } : {}),
    ...(normalized.cutoffDatasets !== undefined ? { cutoffDatasets: normalized.cutoffDatasets } : {}),
  };

  // Existing cutoffs are completely preserved!
  assert.equal(mergedState.cutoffDatasets.length, 1);
  assert.equal(mergedState.cutoffDatasets[0].id, 'ds-existing-1');
  assert.equal(mergedState.applicationStartDate, '2026-09-15');
});

test('28. Scenario L: Backward compatibility with legacy camelCase JSON structure', () => {
  const legacyPayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          datasetTitle: 'Legacy SSC MTS Cutoffs',
          stage: 'Paper-I',
          maxMarks: 100,
          cutoffScoreType: 'Normalized Marks',
          sourceName: 'Official Notification Archive',
          verifiedOfficialSource: false,
          datasetPubliclyActive: true,
          entries: [
            { year: 2024, category: 'UR', cutoffValue: 74.32, zone: 'Northern Region' },
            { year: 2024, category: 'OBC', cutoffValue: 72.15, zone: 'Northern Region' },
          ],
        },
      ],
    },
  };

  const valRes = validateLiveFormJson(legacyPayload);
  assert.equal(valRes.canImport, true);
  assert.equal(valRes.errors.length, 0);

  const normalized = normalizeLiveFormJson(legacyPayload);
  const ds = normalized.cutoffDatasets![0];
  assert.equal(ds.title, 'Legacy SSC MTS Cutoffs');
  assert.equal(ds.stage, 'Paper-I');
  assert.equal(ds.max_marks, 100);
  assert.equal(ds.cutoff_type, 'Normalized Marks');
  assert.equal(ds.is_verified, false);
  assert.equal(ds.is_enabled, true);
  assert.equal(ds.records[0].cutoff_value, 74.32);
  assert.equal(ds.records[0].zone, 'Northern Region');
});

test('29. Scenario M: Public cutoff rendering simulation from imported data', () => {
  const importedPayload = {
    schemaVersion: '1.0',
    form: {
      cutoffDatasets: [
        {
          title: 'SSC CHSL Tier-I Matrix',
          max_marks: 200,
          records: [
            { year: 2025, category: 'UR', cutoff_value: 144.25858 },
            { year: 2025, category: 'SC', cutoff_value: 125.40250 },
            { year: 2024, category: 'UR', cutoff_value: 156.42531 },
            { year: 2024, category: 'SC', cutoff_value: 138.25410 },
          ],
        },
      ],
    },
  };

  const normalized = normalizeLiveFormJson(importedPayload);
  const dataset = normalized.cutoffDatasets![0];

  // Simulate CutoffTrendsSection logic:
  // 1. Group records by year
  const distinctYears = Array.from(new Set(dataset.records.map((r) => r.year))).sort((a, b) => b - a);
  assert.deepEqual(distinctYears, [2025, 2024]);

  // 2. Matrix cell values for exact rendering
  const y2025Records = dataset.records.filter((r) => r.year === 2025);
  const ur2025 = y2025Records.find((r) => r.category === 'UR');
  const sc2025 = y2025Records.find((r) => r.category === 'SC');

  assert.equal(ur2025?.cutoff_value, 144.25858);
  assert.equal(sc2025?.cutoff_value, 125.40250);

  // 3. Exact float formatting (no toFixed rounding in raw cell)
  assert.equal(`${ur2025?.cutoff_value}`, '144.25858');
});

test('30. Complete SSC CHSL 2026 End-to-End Fixture (Verified 2020-2025, 10 Categories Each, Empty 2026)', () => {
  const sscChsl2026Payload = {
    schemaVersion: '1.0',
    form: {
      title: 'SSC Combined Higher Secondary Level (CHSL) Recruitment 2026',
      slug: 'ssc-combined-higher-secondary-level-chsl-recruitment-2026',
      organization: 'Staff Selection Commission (SSC)',
      category: 'SSC',
      vacancies: '3,712 Posts (Approximate)',
      applicationStartDate: '2026-09-07',
      applicationLastDate: '2026-10-07',
      feePaymentLastDate: '2026-10-08',
      correctionStartDate: '2026-10-14',
      correctionLastDate: '2026-10-15',
      officialWebsite: 'https://ssc.gov.in',
      officialApplicationUrl: 'https://ssc.gov.in/portal/login',
      eligibility: '12th Standard or equivalent examination from a recognized Board or University.',
      education: '12th Pass / Intermediate',
      minAge: 18,
      maxAge: 27,
      ageRelaxation: 'OBC: 3 Years | SC/ST: 5 Years | PwBD: 10 Years',
      fee: 'General/OBC/EWS: ₹100 | SC/ST/PwBD/Ex-Servicemen/Women: Exempted',
      selection: 'Tier-I (Computer Based Examination) followed by Tier-II (Objective + Skill/Typing Test).',
      examPattern: 'Tier-I: 100 Objective Questions (200 Marks) in 60 Minutes. Negative Marking: 0.50 per wrong answer.',
      status: 'published',
      featured: true,
      cutoffDatasets: [
        {
          datasetTitle: 'SSC CHSL Tier-I Cutoff Marks – List-I (LDC/JSA/Clerk-Cum-Typist)',
          stage: 'Tier-I CBT',
          maxMarks: 200,
          cutoffScoreType: 'Normalized Marks',
          sourceName: 'Staff Selection Commission (SSC) — CHSLE 2025 Tier-I Result Write-up',
          sourceUrl: 'https://ssc.gov.in/api/attachment/uploads/masterData/Results/writeup_27022026.pdf',
          is_verified: true,
          verified_date: '2026-02-27',
          notes: 'Normalized marks used. Official cutoff marks for candidates shortlisted for Tier-II evaluation. Cycle 2026 is currently active; cutoff marks will be published following examination result.',
          records: [
            // 2025 Tier-I (Declared 2026-02-27)
            { year: 2025, category: 'UR', cutoff_value: 144.25858 },
            { year: 2025, category: 'SC', cutoff_value: 125.40250 },
            { year: 2025, category: 'ST', cutoff_value: 115.25399 },
            { year: 2025, category: 'OBC', cutoff_value: 143.83055 },
            { year: 2025, category: 'EWS', cutoff_value: 141.42492 },
            { year: 2025, category: 'ESM', cutoff_value: 68.26439 },
            { year: 2025, category: 'OH', cutoff_value: 112.15049 },
            { year: 2025, category: 'HH', cutoff_value: 75.38893 },
            { year: 2025, category: 'VH', cutoff_value: 82.72930 },
            { year: 2025, category: 'PwBD-Others', cutoff_value: 55.33338 },

            // 2024 Tier-I (Declared 2024-09-06)
            { year: 2024, category: 'UR', cutoff_value: 157.72984 },
            { year: 2024, category: 'SC', cutoff_value: 133.00392 },
            { year: 2024, category: 'ST', cutoff_value: 120.48512 },
            { year: 2024, category: 'OBC', cutoff_value: 156.42531 },
            { year: 2024, category: 'EWS', cutoff_value: 147.25194 },
            { year: 2024, category: 'ESM', cutoff_value: 82.47651 },
            { year: 2024, category: 'OH', cutoff_value: 121.50492 },
            { year: 2024, category: 'HH', cutoff_value: 77.38893 },
            { year: 2024, category: 'VH', cutoff_value: 123.78593 },
            { year: 2024, category: 'PwBD-Others', cutoff_value: 72.53530 },

            // 2023 Tier-I (Declared 2023-09-27)
            { year: 2023, category: 'UR', cutoff_value: 153.91142 },
            { year: 2023, category: 'SC', cutoff_value: 136.41166 },
            { year: 2023, category: 'ST', cutoff_value: 124.52592 },
            { year: 2023, category: 'OBC', cutoff_value: 152.26953 },
            { year: 2023, category: 'EWS', cutoff_value: 151.09782 },
            { year: 2023, category: 'ESM', cutoff_value: 102.47651 },
            { year: 2023, category: 'OH', cutoff_value: 132.44172 },
            { year: 2023, category: 'HH', cutoff_value: 94.08797 },
            { year: 2023, category: 'VH', cutoff_value: 132.21752 },
            { year: 2023, category: 'PwBD-Others', cutoff_value: 115.27865 },

            // 2022 Tier-I (Declared 2023-05-19)
            { year: 2022, category: 'UR', cutoff_value: 157.72984 },
            { year: 2022, category: 'SC', cutoff_value: 135.46972 },
            { year: 2022, category: 'ST', cutoff_value: 125.79702 },
            { year: 2022, category: 'OBC', cutoff_value: 153.25024 },
            { year: 2022, category: 'EWS', cutoff_value: 151.02975 },
            { year: 2022, category: 'ESM', cutoff_value: 97.98679 },
            { year: 2022, category: 'OH', cutoff_value: 122.72118 },
            { year: 2022, category: 'HH', cutoff_value: 86.70978 },
            { year: 2022, category: 'VH', cutoff_value: 138.31927 },
            { year: 2022, category: 'PwBD-Others', cutoff_value: 83.24763 },

            // 2021 Tier-I (Declared 2022-08-04)
            { year: 2021, category: 'UR', cutoff_value: 140.18226 },
            { year: 2021, category: 'SC', cutoff_value: 112.86061 },
            { year: 2021, category: 'ST', cutoff_value: 104.78368 },
            { year: 2021, category: 'OBC', cutoff_value: 140.12370 },
            { year: 2021, category: 'EWS', cutoff_value: 131.40838 },
            { year: 2021, category: 'ESM', cutoff_value: 55.58610 },
            { year: 2021, category: 'OH', cutoff_value: 107.63592 },
            { year: 2021, category: 'HH', cutoff_value: 65.89994 },
            { year: 2021, category: 'VH', cutoff_value: 89.87114 },
            { year: 2021, category: 'PwBD-Others', cutoff_value: 56.41375 },

            // 2020 Tier-I (Declared 2021-10-27)
            { year: 2020, category: 'UR', cutoff_value: 141.88884 },
            { year: 2020, category: 'SC', cutoff_value: 114.16301 },
            { year: 2020, category: 'ST', cutoff_value: 108.88563 },
            { year: 2020, category: 'OBC', cutoff_value: 139.46324 },
            { year: 2020, category: 'EWS', cutoff_value: 117.59934 },
            { year: 2020, category: 'ESM', cutoff_value: 72.10346 },
            { year: 2020, category: 'OH', cutoff_value: 106.37516 },
            { year: 2020, category: 'HH', cutoff_value: 63.80870 },
            { year: 2020, category: 'VH', cutoff_value: 93.81684 },
            { year: 2020, category: 'PwBD-Others', cutoff_value: 51.12050 },
          ],
        },
      ],
      officialDocuments: [
        {
          title: 'SSC CHSL 2025 Tier-I Official Result Write-up PDF',
          type: 'Official Result',
          url: 'https://ssc.gov.in/api/attachment/uploads/masterData/Results/writeup_27022026.pdf',
          download_url: 'https://ssc.gov.in/api/attachment/uploads/masterData/Results/writeup_27022026.pdf',
          is_verified: true,
        },
      ],
    },
  };

  // 1. Validation test
  const valRes = validateLiveFormJson(sscChsl2026Payload);
  assert.equal(valRes.canImport, true);
  assert.equal(valRes.errors.length, 0);
  assert.equal(valRes.summary.cutoffDatasetsCount, 1);
  assert.equal(valRes.summary.cutoffEntriesCount, 60); // 6 years * 10 categories
  assert.equal(valRes.summary.documentsCount, 1);

  // 2. Normalization test
  const normalized = normalizeLiveFormJson(sscChsl2026Payload);
  assert.equal(normalized.title, 'SSC Combined Higher Secondary Level (CHSL) Recruitment 2026');
  assert.equal(normalized.slug, 'ssc-combined-higher-secondary-level-chsl-recruitment-2026');
  assert.equal(normalized.category, 'SSC');
  assert.equal(normalized.vacancies, '3,712 Posts (Approximate)');
  assert.equal(normalized.feePaymentLastDate, '2026-10-08');

  const ds = normalized.cutoffDatasets![0];
  assert.equal(ds.records.length, 60);
  assert.equal(ds.is_verified, true);
  assert.equal(ds.source_name, 'Staff Selection Commission (SSC) — CHSLE 2025 Tier-I Result Write-up');

  // Verify year 2026 is empty (not in records)
  assert.equal(ds.records.some((r) => r.year === 2026), false);

  // Verify 2025 List-I official exact values
  const r2025UR = ds.records.find((r) => r.year === 2025 && r.category === 'UR');
  assert.equal(r2025UR?.cutoff_value, 144.25858);

  const r2025OBC = ds.records.find((r) => r.year === 2025 && r.category === 'OBC');
  assert.equal(r2025OBC?.cutoff_value, 143.83055);

  const r2025EWS = ds.records.find((r) => r.year === 2025 && r.category === 'EWS');
  assert.equal(r2025EWS?.cutoff_value, 141.42492);

  const r2025SC = ds.records.find((r) => r.year === 2025 && r.category === 'SC');
  assert.equal(r2025SC?.cutoff_value, 125.40250);

  const r2025ST = ds.records.find((r) => r.year === 2025 && r.category === 'ST');
  assert.equal(r2025ST?.cutoff_value, 115.25399);

  const r2025ESM = ds.records.find((r) => r.year === 2025 && r.category === 'ESM');
  assert.equal(r2025ESM?.cutoff_value, 68.26439);

  const r2025OH = ds.records.find((r) => r.year === 2025 && r.category === 'OH');
  assert.equal(r2025OH?.cutoff_value, 112.15049);

  const r2025HH = ds.records.find((r) => r.year === 2025 && r.category === 'HH');
  assert.equal(r2025HH?.cutoff_value, 75.38893);

  const r2025VH = ds.records.find((r) => r.year === 2025 && r.category === 'VH');
  assert.equal(r2025VH?.cutoff_value, 82.72930);

  const r2025PwBD = ds.records.find((r) => r.year === 2025 && r.category === 'PwBD-Others');
  assert.equal(r2025PwBD?.cutoff_value, 55.33338);

  // Verify documents
  assert.equal(normalized.documents?.length, 1);
  assert.equal(normalized.documents![0].url, 'https://ssc.gov.in/api/attachment/uploads/masterData/Results/writeup_27022026.pdf');
});

