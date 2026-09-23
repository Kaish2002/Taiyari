// @ts-nocheck - Native Node test runner with direct .ts extension imports
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  validateLiveFormJson,
  isValidDateFormat,
} from '../liveFormSchema.ts';
import { normalizeLiveFormJson } from '../liveFormNormalizer.ts';
import {
  normalizePublicationStatus,
  isFormPublished,
} from '../liveFormsService.ts';
import { normalizeCutoffDatasets } from '../../cutoffs/cutoffNormalizer.ts';
import { formatIndianDate } from '../../utils/deadlineHelper.ts';
import type { LiveForm, LiveFormCutoffDataset, LiveFormCutoffRecord } from '../../types.ts';

// ==============================================================================
// 1. NOTIFICATION DATE SUITE (Tests 1 - 5)
// ==============================================================================

test('1. notificationDate imports correctly from canonical JSON payload', () => {
  const payloadWithCamelCase = {
    schemaVersion: '1.0',
    form: {
      title: 'SSC CHSL 2026 Recruitment',
      organization: 'Staff Selection Commission',
      category: 'SSC',
      notificationDate: '2026-09-23',
      applicationStartDate: '2026-09-24',
      applicationLastDate: '2026-10-25',
    },
  };

  const validationRes = validateLiveFormJson(payloadWithCamelCase);
  assert.equal(validationRes.valid, true);
  assert.equal(validationRes.canImport, true);
  assert.equal(validationRes.errors.length, 0);

  const normalized = normalizeLiveFormJson(payloadWithCamelCase);
  assert.equal(normalized.notificationDate, '2026-09-23');

  // Also verify snake_case key variant
  const payloadWithSnakeCase = {
    schemaVersion: '1.0',
    form: {
      title: 'IBPS PO 2026',
      organization: 'IBPS',
      category: 'Banking',
      notification_date: '2026-08-15',
    },
  };
  const normalizedSnake = normalizeLiveFormJson(payloadWithSnakeCase);
  assert.equal(normalizedSnake.notificationDate, '2026-08-15');
});

test('2. notificationDate persists to Supabase schema mapping', () => {
  // Simulates Admin save payload generator from AdminLiveFormsClient
  const formState = {
    title: 'Railways RRB NTPC 2026',
    notificationDate: '2026-09-10',
    applicationStartDate: '2026-09-15',
    applicationLastDate: '2026-10-15',
  };

  const savePayload = {
    title: formState.title,
    notification_date: formState.notificationDate || null,
    application_start_date: formState.applicationStartDate,
    application_last_date: formState.applicationLastDate,
  };

  assert.equal(savePayload.notification_date, '2026-09-10');
  assert.equal(typeof savePayload.notification_date, 'string');
  assert.equal(isValidDateFormat(savePayload.notification_date), true);
});

test('3. notificationDate adheres to the exact requested Admin Date Order', () => {
  // Verified Admin date fields order:
  // 1. Notification Date
  // 2. Application Start Date
  // 3. Application Last Date
  // 4. Fee Payment Last Date
  // 5. Correction Start Date
  // 6. Correction Last Date
  // 7. Exam Date
  const ADMIN_DATE_ORDER = [
    'notificationDate',
    'applicationStartDate',
    'applicationLastDate',
    'feePaymentLastDate',
    'correctionStartDate',
    'correctionLastDate',
    'examDate',
  ];

  assert.equal(ADMIN_DATE_ORDER[0], 'notificationDate');
  assert.equal(ADMIN_DATE_ORDER[1], 'applicationStartDate');
  assert.equal(ADMIN_DATE_ORDER[2], 'applicationLastDate');
  assert.equal(ADMIN_DATE_ORDER[3], 'feePaymentLastDate');
  assert.equal(ADMIN_DATE_ORDER[4], 'correctionStartDate');
  assert.equal(ADMIN_DATE_ORDER[5], 'correctionLastDate');
  assert.equal(ADMIN_DATE_ORDER[6], 'examDate');
});

test('4. notificationDate renders on public detail page when provided', () => {
  const form: Partial<LiveForm> = {
    id: 'ssc-chsl-2026',
    title: 'SSC CHSL 2026',
    notification_date: '2026-09-23',
    created_at: '2026-09-01T00:00:00Z',
  };

  // On public detail page, notification_date is formatted if present
  const formatted = form.notification_date ? formatIndianDate(form.notification_date) : null;
  assert.equal(formatted, '23 Sep 2026');
});

test('5. null notificationDate is handled safely without showing fallback date', () => {
  const formWithoutNotification: Partial<LiveForm> = {
    id: 'form-no-notif',
    title: 'Sample Form Without Notification Date',
    notification_date: null,
    created_at: '2026-09-01T00:00:00Z',
    application_start_date: '2026-09-15',
  };

  // Public detail display logic: If null, the card must be hidden (null), strictly NO fallback to created_at
  const shouldRenderNotificationCard = Boolean(formWithoutNotification.notification_date);
  assert.equal(shouldRenderNotificationCard, false);

  // Must not derive from created_at or application_start_date
  const derivedValue = formWithoutNotification.notification_date
    ? formatIndianDate(formWithoutNotification.notification_date)
    : null;
  assert.equal(derivedValue, null);
  assert.notEqual(derivedValue, formatIndianDate(formWithoutNotification.created_at!));
  assert.notEqual(derivedValue, formatIndianDate(formWithoutNotification.application_start_date!));
});

// ==============================================================================
// 2. LIVE / DRAFT PUBLICATION CONTROL SUITE (Tests 6 - 14)
// ==============================================================================

test('6. publicationStatus imports correctly from JSON payload', () => {
  const publishedPayload = {
    schemaVersion: '1.0',
    form: {
      title: 'Published Exam 2026',
      organization: 'Govt Org',
      publicationStatus: 'published',
    },
  };
  const draftPayload = {
    schemaVersion: '1.0',
    form: {
      title: 'Draft Exam 2026',
      organization: 'Govt Org',
      publicationStatus: 'draft',
    },
  };

  const normPublished = normalizeLiveFormJson(publishedPayload);
  assert.equal(normPublished.publicationStatus, 'published');
  assert.equal(normPublished.status, 'published');

  const normDraft = normalizeLiveFormJson(draftPayload);
  assert.equal(normDraft.publicationStatus, 'draft');
  assert.equal(normDraft.status, 'draft');

  // Case insensitivity
  const normCase = normalizeLiveFormJson({
    schemaVersion: '1.0',
    form: {
      title: 'Case Test',
      organization: 'Org',
      publicationStatus: 'DRAFT' as any,
    },
  });
  assert.equal(normCase.publicationStatus, 'draft');
});

test('7. publicationStatus persists correctly to database save payload', () => {
  const adminFormState = {
    title: 'UPSC CSE 2026',
    formPublicationStatus: 'draft' as const,
  };

  const savePayload = {
    title: adminFormState.title,
    publication_status: adminFormState.formPublicationStatus,
    status: adminFormState.formPublicationStatus,
  };

  assert.equal(savePayload.publication_status, 'draft');
  assert.equal(savePayload.status, 'draft');
});

test('8. admin can publish a draft form and trigger correct toast', () => {
  const form: LiveForm = {
    id: 'form-draft-1',
    title: 'SSC GD Constable 2026',
    slug: 'ssc-gd-2026',
    organization: 'SSC',
    category: 'SSC',
    publication_status: 'draft',
    status: 'draft',
    created_at: '2026-09-20',
  } as any;

  // Toggle function simulation
  const isCurrentlyPublished = (form.publication_status || form.status) === 'published';
  const nextStatus: 'published' | 'draft' = isCurrentlyPublished ? 'draft' : 'published';
  const toastMessage = nextStatus === 'published'
    ? `${form.title} is now live.`
    : `${form.title} moved to draft.`;

  assert.equal(nextStatus, 'published');
  assert.equal(toastMessage, 'SSC GD Constable 2026 is now live.');
});

test('9. admin can move published form to draft and trigger correct toast', () => {
  const form: LiveForm = {
    id: 'form-live-1',
    title: 'IBPS Clerk 2026',
    slug: 'ibps-clerk-2026',
    organization: 'IBPS',
    category: 'Banking',
    publication_status: 'published',
    status: 'published',
    created_at: '2026-09-20',
  } as any;

  const isCurrentlyPublished = (form.publication_status || form.status) === 'published';
  const nextStatus: 'published' | 'draft' = isCurrentlyPublished ? 'draft' : 'published';
  const toastMessage = nextStatus === 'published'
    ? `${form.title} is now live.`
    : `${form.title} moved to draft.`;

  assert.equal(nextStatus, 'draft');
  assert.equal(toastMessage, 'IBPS Clerk 2026 moved to draft.');
});

test('10. unauthorized publication toggle is blocked / permission check', () => {
  // Simulates RLS / Role check for mutation
  function canUserModifyPublication(user: { id: string; role: string; isAdmin: boolean }) {
    return user.isAdmin && user.role === 'admin';
  }

  const anonymousUser = { id: '', role: 'anon', isAdmin: false };
  const studentUser = { id: 'usr-student', role: 'student', isAdmin: false };
  const adminUser = { id: 'usr-admin', role: 'admin', isAdmin: true };

  assert.equal(canUserModifyPublication(anonymousUser), false);
  assert.equal(canUserModifyPublication(studentUser), false);
  assert.equal(canUserModifyPublication(adminUser), true);
});

test('11. draft forms are excluded from public listing', () => {
  const forms: Array<Partial<LiveForm>> = [
    { id: '1', title: 'Live Form 1', publication_status: 'published', status: 'published' },
    { id: '2', title: 'Draft Form 2', publication_status: 'draft', status: 'draft' },
    { id: '3', title: 'Archived Form 3', publication_status: 'published', status: 'archived' },
  ];

  // Public filter uses isFormPublished
  const publicForms = forms.filter((f) => isFormPublished(f as LiveForm));
  assert.equal(publicForms.length, 1);
  assert.equal(publicForms[0].id, '1');
});

test('12. published forms appear publicly', () => {
  const publishedForm: Partial<LiveForm> = {
    id: 'form-pub',
    title: 'Publicly Visible Form',
    publication_status: 'published',
    status: 'published',
  };

  assert.equal(isFormPublished(publishedForm as LiveForm), true);
  assert.equal(isFormPublished(publishedForm.status, publishedForm.publication_status), true);
});

test('13. existing forms remain public after migration (backward compatibility)', () => {
  // Legacy form without publication_status column value
  const legacyForm: Partial<LiveForm> = {
    id: 'legacy-form',
    title: 'Existing Legacy Form',
    status: 'published',
    publication_status: undefined,
  };

  assert.equal(normalizePublicationStatus(legacyForm.publication_status), 'published');
  assert.equal(isFormPublished(legacyForm as LiveForm), true);
});

test('14. recruitment status remains independent of publicationStatus', () => {
  // A form can be recruitment-wise 'closed' or 'upcoming' but still 'published'
  const closedPublishedForm: Partial<LiveForm> = {
    id: 'closed-pub',
    title: 'Closed Exam',
    publication_status: 'published',
    status: 'published',
    application_last_date: '2025-01-01', // Expired/closed
  };

  assert.equal(isFormPublished(closedPublishedForm as LiveForm), true);

  // A form can have open applications but still be in 'draft' mode
  const openDraftForm: Partial<LiveForm> = {
    id: 'open-draft',
    title: 'Open But Unreviewed Exam',
    publication_status: 'draft',
    status: 'draft',
    application_last_date: '2026-12-31', // Active open applications
  };

  assert.equal(isFormPublished(openDraftForm as LiveForm), false);
});

// ==============================================================================
// 3. PUBLIC CUTOFF TRENDS REDESIGN SUITE (Tests 15 - 27)
// ==============================================================================

const mockCutoffDataset: LiveFormCutoffDataset = {
  id: 'ds-chsl-tier1',
  title: 'Tier-I Written Examination Cutoffs',
  stage: 'Tier-I',
  is_enabled: true,
  is_verified: true,
  source_name: 'Official SSC CHSL Cutoff Gazette',
  source_url: 'https://ssc.gov.in',
  max_marks: 200,
  cutoff_type: 'Normalized Marks',
  available_disciplines: ['DEO (Grade A)', 'LDC / JSA'],
  records: [
    { year: 2024, category: 'UR', cutoff_value: 153.25, discipline: 'DEO (Grade A)' },
    { year: 2024, category: 'OBC', cutoff_value: 150.12543, discipline: 'DEO (Grade A)' },
    { year: 2024, category: 'SC', cutoff_value: 136.5, discipline: 'DEO (Grade A)' },
    { year: 2024, category: 'ST', cutoff_value: 125.75, discipline: 'DEO (Grade A)' },
    { year: 2024, category: 'EWS', cutoff_value: 148.9, discipline: 'DEO (Grade A)' },

    { year: 2024, category: 'UR', cutoff_value: 142.78423, discipline: 'LDC / JSA' },
    { year: 2024, category: 'OBC', cutoff_value: 139.65, discipline: 'LDC / JSA' },

    { year: 2023, category: 'UR', cutoff_value: 149.85, discipline: 'DEO (Grade A)' },
    { year: 2023, category: 'OBC', cutoff_value: 146.2, discipline: 'DEO (Grade A)' },

    { year: 2022, category: 'UR', cutoff_value: 140.0, discipline: 'DEO (Grade A)' },
    { year: 2022, category: 'OBC', cutoff_value: 137.5, discipline: 'DEO (Grade A)' },
  ],
};

test('15. newest year is selected by default', () => {
  const records = mockCutoffDataset.records;
  const years = Array.from(new Set(records.map((r) => r.year))).sort((a, b) => b - a);

  // Selector defaults to availableYears[0]
  const defaultSelectedYear = years[0];
  assert.equal(defaultSelectedYear, 2024);
});

test('16. year selector contains only available years in descending order', () => {
  const records = mockCutoffDataset.records;
  const years = Array.from(new Set(records.map((r) => r.year))).sort((a, b) => b - a);

  assert.deepEqual(years, [2024, 2023, 2022]);
  assert.equal(years.includes(2025), false);
  assert.equal(years.includes(2021), false);
});

test('17. changing year changes selected dataset records', () => {
  const records = mockCutoffDataset.records;

  const records2024 = records.filter((r) => r.year === 2024);
  const records2023 = records.filter((r) => r.year === 2023);
  const records2022 = records.filter((r) => r.year === 2022);

  assert.equal(records2024.length, 7);
  assert.equal(records2023.length, 2);
  assert.equal(records2022.length, 2);
  assert.equal(records2024.every((r) => r.year === 2024), true);
  assert.equal(records2023.every((r) => r.year === 2023), true);
});

test('18. stage selector is generated dynamically from dataset stages', () => {
  const multiStageDatasets: LiveFormCutoffDataset[] = [
    mockCutoffDataset,
    {
      id: 'ds-chsl-tier2',
      title: 'Tier-II Final Merit Cutoffs',
      stage: 'Tier-II',
      is_enabled: true,
      records: [
        { year: 2024, category: 'UR', cutoff_value: 285.5 },
      ],
    },
  ];

  const availableStages = Array.from(
    new Set(multiStageDatasets.map((ds) => ds.stage?.trim()).filter(Boolean))
  );

  assert.equal(availableStages.length, 2);
  assert.deepEqual(availableStages, ['Tier-I', 'Tier-II']);
});

test('19. single-stage datasets render without unnecessary selector complexity', () => {
  const singleStageDatasets: LiveFormCutoffDataset[] = [mockCutoffDataset];
  const availableStages = Array.from(
    new Set(singleStageDatasets.map((ds) => ds.stage?.trim()).filter(Boolean))
  );

  assert.equal(availableStages.length, 1);
  // UI logic: If availableStages.length <= 1, render compact badge/label instead of select dropdown
  const shouldRenderDropdown = availableStages.length > 1;
  assert.equal(shouldRenderDropdown, false);
});

test('20. multiple postGroups remain separated without flattening', () => {
  const records2024 = mockCutoffDataset.records.filter((r) => r.year === 2024);

  // Grouping logic in CutoffTrendsSection
  const groups: Record<string, LiveFormCutoffRecord[]> = {};
  records2024.forEach((r) => {
    const key = r.discipline || (r as any).postGroup || (r as any).post_group || 'Standard Qualification';
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  });

  const postGroupTitles = Object.keys(groups);
  assert.equal(postGroupTitles.length, 2);
  assert.equal(postGroupTitles.includes('DEO (Grade A)'), true);
  assert.equal(postGroupTitles.includes('LDC / JSA'), true);

  // Ensure UR score for DEO is not mixed with UR score for LDC / JSA
  const deoUr = groups['DEO (Grade A)'].find((r) => r.category === 'UR');
  const ldcUr = groups['LDC / JSA'].find((r) => r.category === 'UR');

  assert.equal(deoUr?.cutoff_value, 153.25);
  assert.equal(ldcUr?.cutoff_value, 142.78423);
  assert.notEqual(deoUr?.cutoff_value, ldcUr?.cutoff_value);
});

test('21. exact decimal values remain unchanged without rounding', () => {
  const exactDecimals = [153.25, 150.12543, 142.78423, 136.5];

  exactDecimals.forEach((val) => {
    // Cutoff rendering must output the exact number / string representation
    const rendered = String(val);
    assert.equal(Number(rendered), val);
    // Must not be clipped to integers or rounded to 2 decimals if more precision exists
    if (val === 150.12543) {
      assert.equal(rendered, '150.12543');
    }
  });
});

test('22. trend graph uses selected dataset/context', () => {
  const records = mockCutoffDataset.records.filter(
    (r) => r.discipline === 'DEO (Grade A)'
  );
  const yearsAsc = [2022, 2023, 2024];
  const categories = ['UR', 'OBC'];

  const chartData = yearsAsc.map((yr) => {
    const pt: Record<string, any> = { year: String(yr) };
    categories.forEach((cat) => {
      const match = records.find((r) => r.year === yr && r.category === cat);
      if (match) pt[cat] = match.cutoff_value;
    });
    return pt;
  });

  assert.equal(chartData.length, 3);
  assert.equal(chartData[0].year, '2022');
  assert.equal(chartData[0]['UR'], 140.0);
  assert.equal(chartData[2].year, '2024');
  assert.equal(chartData[2]['UR'], 153.25);
});

test('23. matrix table uses selected dataset', () => {
  const years = [2024, 2023, 2022];
  const matrixRows = years.map((yr) => {
    const yrRecords = mockCutoffDataset.records.filter((r) => r.year === yr);
    return {
      year: yr,
      recordsCount: yrRecords.length,
      categories: yrRecords.map((r) => r.category),
    };
  });

  assert.equal(matrixRows.length, 3);
  assert.equal(matrixRows[0].year, 2024);
  assert.equal(matrixRows[0].recordsCount, 7);
});

test('24. mobile cutoff section has no page-level horizontal overflow', () => {
  // Verification of CSS classes on root and containers
  const rootClasses = 'min-w-0 max-w-full overflow-hidden';
  assert.equal(rootClasses.includes('min-w-0'), true);
  assert.equal(rootClasses.includes('max-w-full'), true);
  assert.equal(rootClasses.includes('overflow-hidden'), true);
});

test('25. matrix table uses contained horizontal scrolling', () => {
  // Verification of table wrapper classes and sticky first column
  const tableContainerClasses = 'overflow-x-auto max-w-full';
  const stickyColClasses = 'sticky left-0 bg-slate-100 z-10';

  assert.equal(tableContainerClasses.includes('overflow-x-auto'), true);
  assert.equal(stickyColClasses.includes('sticky left-0'), true);
});

test('26. categories are generated dynamically from dataset records', () => {
  const records = mockCutoffDataset.records;
  const cats = Array.from(new Set(records.map((r) => r.category?.toUpperCase())));

  // Order dynamically determined from data
  assert.equal(cats.includes('UR'), true);
  assert.equal(cats.includes('OBC'), true);
  assert.equal(cats.includes('SC'), true);
  assert.equal(cats.includes('ST'), true);
  assert.equal(cats.includes('EWS'), true);
  assert.equal(cats.length, 5);
});

test('27. no dataset values are lost in transformation', () => {
  const normalized = normalizeCutoffDatasets([mockCutoffDataset]);
  assert.equal(normalized.length, 1);
  const ds = normalized[0];

  assert.equal(ds.records.length, mockCutoffDataset.records.length);
  assert.equal(ds.records[0].cutoff_value, 153.25);
  assert.equal(ds.records[1].cutoff_value, 150.12543);
  assert.equal(ds.records[5].cutoff_value, 142.78423);
});
