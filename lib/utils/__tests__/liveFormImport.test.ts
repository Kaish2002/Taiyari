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

