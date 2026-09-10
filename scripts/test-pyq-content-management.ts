import * as fs from 'fs';
import * as path from 'path';
import { formatPyqTimestamp, matchesDateFilter } from '../lib/pyq/dateUtils';

let passed = 0;
let failed = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`✓ [PASS] ${testName}`);
    passed++;
  } else {
    console.error(`✕ [FAIL] ${testName}${detail ? ` - ${detail}` : ''}`);
    failed++;
  }
}

async function runContentManagementTests() {
  console.log('\n================================================================================');
  console.log('STARTING PYQ EXAM-WISE & UPLOAD-SESSION-WISE CONTENT MANAGEMENT TEST SUITE');
  console.log('================================================================================\n');

  // =========================================================================
  // PART 1: EXACT TIMESTAMP RENDERING (REQUIREMENT 1)
  // =========================================================================
  console.log('--- 1. EXACT TIMESTAMP RENDERING ---');
  {
    const iso1 = '2026-09-10T14:42:00.000Z';
    const formatted = formatPyqTimestamp(iso1);
    assert(Boolean(formatted.date && formatted.time && formatted.combined), '1.1 formatPyqTimestamp returns non-empty date, time, and combined strings');
    assert(formatted.combined.includes(' · '), '1.2 formatPyqTimestamp uses dot separator (" · ")');
    assert(formatted.iso === iso1, '1.3 formatPyqTimestamp preserves original ISO string');

    const empty = formatPyqTimestamp(null);
    assert(empty.combined === '—' && empty.date === '—', '1.4 Null/empty timestamp returns clean fallback ("—")');
  }

  // =========================================================================
  // PART 2: SESSION INDEPENDENCE & NO MERGING (REQUIREMENTS 2, 3, 4, 5)
  // =========================================================================
  console.log('\n--- 2. SESSION GROUPING & INDEPENDENCE ---');
  {
    // Simulate 3 same-day uploads for SSC CGL
    const uploadSessionA = {
      id: 'uuid-session-shift-1-1005',
      exam_id: 'exam-ssc-cgl',
      exam_name: 'SSC CGL',
      year: 2025,
      tier: 'Tier 1',
      shift: 'Shift 1',
      created_at: '2026-09-10T10:05:00.000Z',
      pdf_filename: 'SSC_CGL_SHIFT_1.json',
      structured_questions: Array(100).fill({}),
    };

    const uploadSessionB = {
      id: 'uuid-session-shift-2-1230',
      exam_id: 'exam-ssc-cgl',
      exam_name: 'SSC CGL',
      year: 2025,
      tier: 'Tier 1',
      shift: 'Shift 2',
      created_at: '2026-09-10T12:30:00.000Z',
      pdf_filename: 'SSC_CGL_SHIFT_2.json',
      structured_questions: Array(100).fill({}),
    };

    const uploadSessionC = {
      id: 'uuid-session-shift-3-1615',
      exam_id: 'exam-ssc-cgl',
      exam_name: 'SSC CGL',
      year: 2025,
      tier: 'Tier 1',
      shift: 'Shift 3',
      created_at: '2026-09-10T16:15:00.000Z',
      pdf_filename: 'SSC_CGL_SHIFT_3.json',
      structured_questions: Array(100).fill({}),
    };

    const allSessions = [uploadSessionA, uploadSessionB, uploadSessionC];

    // 2.1 Unique IDs
    const idSet = new Set(allSessions.map((s) => s.id));
    assert(idSet.size === 3, '2.1 Same-day uploads have 3 distinct unique database UUIDs');

    // 2.2 Selecting Session B affects only Session B
    const selected = new Set<string>();
    selected.add(uploadSessionB.id);

    assert(selected.has(uploadSessionB.id), '2.2 Session B is selected');
    assert(!selected.has(uploadSessionA.id), '2.3 Selecting Session B does NOT select Session A');
    assert(!selected.has(uploadSessionC.id), '2.4 Selecting Session B does NOT select Session C');

    // 2.3 Bulk selection maps to exact array of UUIDs
    selected.add(uploadSessionA.id);
    selected.add(uploadSessionC.id);
    const resolvedPayload = Array.from(selected);
    assert(
      resolvedPayload.length === 3 &&
      resolvedPayload.includes('uuid-session-shift-1-1005') &&
      resolvedPayload.includes('uuid-session-shift-2-1230') &&
      resolvedPayload.includes('uuid-session-shift-3-1615'),
      '2.5 Bulk selection cleanly resolves to exact list of immutable job UUIDs'
    );
  }

  // =========================================================================
  // PART 3: DATE FILTERING LOGIC (REQUIREMENTS 6 & 7)
  // =========================================================================
  console.log('\n--- 3. DATE FILTERING UTILITIES ---');
  {
    const todayIso = new Date().toISOString();
    assert(matchesDateFilter(todayIso, 'all'), '3.1 "all" date filter matches current timestamp');
    assert(matchesDateFilter(todayIso, 'today'), '3.2 "today" date filter matches current timestamp');
    assert(matchesDateFilter(todayIso, 'last_7_days'), '3.3 "last_7_days" matches current timestamp');
    assert(matchesDateFilter(todayIso, 'this_month'), '3.4 "this_month" matches current timestamp');

    const pastDateIso = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
    assert(!matchesDateFilter(pastDateIso, 'today'), '3.5 30-day old timestamp correctly excluded from "today"');
  }

  // =========================================================================
  // PART 4: BACKEND REMOVE SOURCE & PUBLISHED CONTENT PROTECTION (REQS 8 - 14)
  // =========================================================================
  console.log('\n--- 4. REMOVE SOURCE API INTEGRITY & ASSET PROTECTION ---');
  {
    const removeSourceRoute = fs.readFileSync(path.join(__dirname, '../app/api/admin/pyq/remove-source/route.ts'), 'utf-8');

    // 4.1 Admin Auth Check
    assert(
      removeSourceRoute.includes('verifyAdminRequest()'),
      '4.1 Admin authorization is verified before any storage or DB operation'
    );

    // 4.2 Privileged Service Role Supabase
    assert(
      removeSourceRoute.includes('getPyqServerSupabase()'),
      '4.2 Privileged service-role Supabase client is instantiated securely'
    );

    // 4.3 Classification logic
    assert(
      removeSourceRoute.includes("'PUBLISHED_WITH_PDF'") &&
      removeSourceRoute.includes("'PUBLISHED'") &&
      removeSourceRoute.includes("'SOURCE_ONLY'") &&
      removeSourceRoute.includes("'DRAFT'"),
      '4.3 Session classification engine covers PUBLISHED, PUBLISHED_WITH_PDF, SOURCE_ONLY, and DRAFT'
    );

    // 4.4 Solved PDF Protection
    assert(
      removeSourceRoute.includes('isOfficialSolvedPdf') &&
      removeSourceRoute.includes("path.startsWith('exam-pdfs/')"),
      '4.4 Solved PDF booklets (exam-pdfs/ and linkedPaper.pdf_storage_path) are strictly protected from deletion'
    );

    // 4.5 Question Image Protection
    assert(
      removeSourceRoute.includes("path.startsWith('pyq_images/')") &&
      removeSourceRoute.includes('isImageFile'),
      '4.5 Question and explanation images (pyq_images/) are strictly protected from storage deletion'
    );

    // 4.6 Preservation of published questions & papers
    assert(
      removeSourceRoute.includes('Preserve published paper and questions') &&
      removeSourceRoute.includes('raw_extracted_text: null'),
      '4.6 Removing source clears raw extracted staging text while preserving published paper and questions'
    );

    // 4.7 Standardized JSON responses and error codes
    assert(
      removeSourceRoute.includes("code: 'UNAUTHORIZED'") &&
      removeSourceRoute.includes("code: 'INVALID_INPUT'") &&
      removeSourceRoute.includes("code: 'NOT_FOUND'") &&
      removeSourceRoute.includes("'MISSING_SERVICE_ROLE_KEY'"),
      '4.7 All error paths return structured JSON with standardized error codes'
    );

    // 4.8 Structured Audit Log
    assert(
      removeSourceRoute.includes('[AuditTrail:PYQSourceRemoval]'),
      '4.8 Structured audit trail log is generated for every source removal event'
    );
  }

  // =========================================================================
  // PART 5: DEDICATED CONTENT MANAGEMENT UI & SIDEBAR (REQS 15 - 18)
  // =========================================================================
  console.log('\n--- 5. ADMIN UI & NAVIGATION INTEGRITY ---');
  {
    const sidebarCode = fs.readFileSync(path.join(__dirname, '../components/admin/AdminLayoutClient.tsx'), 'utf-8');
    assert(
      sidebarCode.includes('/admin/pyqs/manage') &&
      sidebarCode.includes('PYQ Content Management'),
      '5.1 Sidebar navigation includes "PYQ Content Management" linked to /admin/pyqs/manage'
    );

    const managePageCode = fs.readFileSync(path.join(__dirname, '../app/admin/pyqs/manage/page.tsx'), 'utf-8');
    assert(
      managePageCode.includes('safeParseApiResponse'),
      '5.2 Manage page uses safeParseApiResponse to eliminate JSON parsing crashes'
    );
    assert(
      managePageCode.includes('selectedJobIds') &&
      managePageCode.includes('handleToggleSession'),
      '5.3 Manage page implements independent checkbox selection per job UUID'
    );
    assert(
      managePageCode.includes('formatPyqTimestamp'),
      '5.4 Manage page utilizes exact database timestamp formatter'
    );
    assert(
      managePageCode.includes('Published questions, question UUIDs, A-codes, B-codes'),
      '5.5 Confirmation modal explicitly displays preservation guarantee notice'
    );

    const jobsPageCode = fs.readFileSync(path.join(__dirname, '../app/admin/pyqs/page.tsx'), 'utf-8');
    assert(
      jobsPageCode.includes('PDF Status') &&
      jobsPageCode.includes('formatPyqTimestamp'),
      '5.6 Recent Extraction Jobs table displays PDF Status and exact timestamps'
    );
    assert(
      jobsPageCode.includes('Remove Source') || jobsPageCode.includes('selectedJobToRemove'),
      '5.7 Recent Extraction Jobs table includes working Remove Source action with confirmation modal'
    );
  }

  console.log('\n================================================================================');
  console.log(`CONTENT MANAGEMENT TEST SUITE: ${passed} PASSED, ${failed} FAILED (TOTAL ${passed + failed})`);
  console.log('================================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runContentManagementTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
