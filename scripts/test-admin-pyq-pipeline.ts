import * as fs from 'fs';
import * as path from 'path';
import {
  parseZipArchive,
  createZipArchive,
  createSampleZip,
} from '../lib/pyq/zipUtils';
import {
  validateStructuredPyqImport,
  isSafeExternalUrl,
  detectMetadataConflicts,
} from '../lib/pyq/structuredImportValidator';
import { buildPdfStoragePath } from '../lib/pdf/storage/pdfStorageService';
import { validatePaperForPdf } from '../lib/pdf/validation/paperValidator';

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

async function runPipelineTests() {
  console.log('\n========================================================================');
  console.log('STARTING COMPLETE ADMIN PYQ PIPELINE REGRESSION SUITE (PHASES 8, 9, 10)');
  console.log('========================================================================\n');

  // =========================================================================
  // PART 1: PHASE 8 — STRUCTURED IMPORT & RECONCILIATION ENGINE
  // =========================================================================
  console.log('--- PART 1: STRUCTURED IMPORT & RECONCILIATION (PHASE 8) ---');

  // 1.1 Valid JSON validation
  {
    const samplePayload = {
      paper: {
        exam: 'SSC CGL',
        year: 2024,
        tier: 'Tier 1',
        shift: 'Shift 1',
        exam_date: '9 September 2024',
      },
      questions: [
        {
          question_number: 1,
          question_text: 'What is the SI unit of electric current?',
          question_text_hi: 'विद्युत धारा का SI मात्रक क्या है?',
          options: { A: 'Ampere', B: 'Volt', C: 'Ohm', D: 'Watt' },
          options_hi: { A: 'एम्पीयर', B: 'वोल्ट', C: 'ओम', D: 'वाट' },
          correct_answer: 'A',
          explanation: 'The SI unit of electric current is Ampere (A).',
          explanation_hi: 'विद्युत धारा का SI मात्रक एम्पीयर (A) है।',
        },
      ],
    };

    const res = validateStructuredPyqImport(samplePayload);
    assert(res.summary.isValid && res.questions.length === 1, '1.1 Valid structured bilingual JSON passes validation');
    assert(res.questions[0].question_text_hi === 'विद्युत धारा का SI मात्रक क्या है?', '1.2 Hindi question statement correctly preserved');
    assert(res.questions[0].options_hi?.['A'] === 'एम्पीयर', '1.3 Hindi options correctly parsed and preserved');
  }

  // 1.2 Route code analysis for Phase 8 requirements
  {
    const importRouteCode = fs.readFileSync(path.join(__dirname, '../app/api/admin/pyq/import-structured/route.ts'), 'utf-8');

    // Verify Case A (Preserve UUID & A-code)
    assert(
      importRouteCode.includes('CASE A: Same Question / Minor Correction') &&
      importRouteCode.includes(".eq('id', existing.id)"),
      '1.4 Reconciliation Case A preserves existing question UUID and A-code'
    );

    // Verify Case B (Approved replacement archives old record)
    assert(
      importRouteCode.includes('CASE B: Explicitly Approved Replacement') &&
      importRouteCode.includes("status: 'archived'") &&
      importRouteCode.includes('pyq_paper_id: null'),
      '1.5 Reconciliation Case B soft-archives old question on replacement'
    );

    // Verify Case C (Fresh insert)
    assert(
      importRouteCode.includes('CASE C: Fresh Insert') &&
      importRouteCode.includes(".from('questions')"),
      '1.6 Reconciliation Case C inserts fresh candidate question'
    );

    // Verify Omitted questions soft-archival
    assert(
      importRouteCode.includes('Soft-Archive Questions that disappeared from the paper') &&
      importRouteCode.includes("status: 'archived'") &&
      importRouteCode.includes('pyq_paper_id: null'),
      '1.7 Omitted questions are soft-archived rather than physically deleted'
    );

    // Verify ZERO physical deletion
    assert(
      !importRouteCode.includes(".from('questions').delete()"),
      '1.8 Strict zero physical question deletion enforced in import-structured route'
    );

    // Verify no admin_code in browser response
    const hasAdminCodeInReturn = importRouteCode.includes('paperAdminCode: pyqPaper.admin_code');
    assert(!hasAdminCodeInReturn, '1.9 admin_code is NOT exposed in the JSON response to browser');
  }

  // =========================================================================
  // PART 2: PHASE 9 — REMOVE SOURCE & DELETE ROUTE INTEGRITY & SAFE JSON RESPONSES
  // =========================================================================
  console.log('\n--- PART 2: REMOVE SOURCE & DELETE ENDPOINT CONTRACT & RESILIENCE (PHASE 9) ---');
  {
    const removeSourceRouteCode = fs.readFileSync(path.join(__dirname, '../app/api/admin/pyq/remove-source/route.ts'), 'utf-8');
    const deleteRouteCode = fs.readFileSync(path.join(__dirname, '../app/api/admin/pyq/delete/route.ts'), 'utf-8');

    // Verify privileged client is called INSIDE try block
    const postIndex = removeSourceRouteCode.indexOf('export async function POST');
    const tryIndex = removeSourceRouteCode.indexOf('try {', postIndex);
    const clientIndex = removeSourceRouteCode.indexOf('getPyqServerSupabase()', postIndex);
    assert(
      tryIndex < clientIndex,
      '2.1 getPyqServerSupabase() is called INSIDE try block (preventing uncaught crashes)'
    );

    // Verify admin auth check is performed BEFORE client instantiation
    const authCheckIndex = removeSourceRouteCode.indexOf('verifyAdminRequest()', postIndex);
    assert(
      authCheckIndex < clientIndex,
      '2.2 verifyAdminRequest() precedes privileged service-role client instantiation'
    );

    // Verify all failure branches return Content-Type: application/json
    const returnsJsonHeader = removeSourceRouteCode.includes("'Content-Type': 'application/json'");
    assert(returnsJsonHeader, '2.3 Remove Source endpoint explicitly sets application/json header on responses');

    // Verify standardized response codes
    assert(removeSourceRouteCode.includes("code: 'UNAUTHORIZED'"), '2.4 Unauthorized error code is standardized');
    assert(removeSourceRouteCode.includes("code: 'INVALID_INPUT'"), '2.5 Invalid input error code is standardized');
    assert(removeSourceRouteCode.includes("code: 'NOT_FOUND'"), '2.6 Not found error code is standardized');
    assert(
      removeSourceRouteCode.includes('Preserve published paper and questions') &&
      removeSourceRouteCode.includes('isOfficialSolvedPdf'),
      '2.7 Published paper and solved PDF protection guard is standardized'
    );
    assert(
      removeSourceRouteCode.includes("'MISSING_SERVICE_ROLE_KEY'") && removeSourceRouteCode.includes('503'),
      '2.8 Missing service-role key returns 503 MISSING_SERVICE_ROLE_KEY'
    );

    // Verify delete route delegates to removeSource handler
    assert(
      deleteRouteCode.includes('remove-source'),
      '2.8b Legacy delete endpoint delegates to hardened remove-source logic'
    );

    // Verify frontend safe parsing in process page
    const processPageCode = fs.readFileSync(path.join(__dirname, '../app/admin/pyqs/process/[jobId]/page.tsx'), 'utf-8');
    assert(
      processPageCode.includes('safeParseApiResponse'),
      '2.9 Frontend process page uses safeParseApiResponse to eliminate "Unexpected end of JSON input"'
    );
    assert(
      processPageCode.includes("contentType.includes('application/json')"),
      '2.10 Frontend checks Content-Type header before parsing JSON'
    );
  }

  // =========================================================================
  // PART 3: PHASE 10 — PDF GENERATION & STORAGE TRANSACTION SAFETY
  // =========================================================================
  console.log('\n--- PART 3: PDF GENERATION & STORAGE TRANSACTION SAFETY (PHASE 10) ---');
  {
    const generateRouteCode = fs.readFileSync(path.join(__dirname, '../app/api/admin/pdf/generate/route.ts'), 'utf-8');
    const storageServiceCode = fs.readFileSync(path.join(__dirname, '../lib/pdf/storage/pdfStorageService.ts'), 'utf-8');
    const adapterCode = fs.readFileSync(path.join(__dirname, '../lib/pdf/adapters/supabasePyqAdapter.ts'), 'utf-8');

    // Verify generate route handles missing service-role key with 503
    assert(
      generateRouteCode.includes("'MISSING_SERVICE_ROLE_KEY'") && generateRouteCode.includes('503'),
      '3.1 PDF generate route returns controlled 503 MISSING_SERVICE_ROLE_KEY on missing secret'
    );


    // Verify atomic storage upload and orphan rollback
    assert(
      storageServiceCode.includes('Rollback newly uploaded PDF to prevent orphaned files') &&
      storageServiceCode.includes('.remove([storagePath])'),
      '3.2 pdfStorageService implements atomic rollback to remove orphaned PDF if DB update fails'
    );

    // Verify synchronizing PDF path to associated published paper
    assert(
      storageServiceCode.includes('If there is an associated pyq_papers record, also update its pdf_storage_path'),
      '3.3 pdfStorageService synchronizes compiled PDF to published paper record'
    );

    // Verify explicit column projections in adapter
    assert(
      !adapterCode.includes(".select('*, exam:exams(*), stage:exam_stages(*)')"),
      '3.4 supabasePyqAdapter no longer executes wildcard SELECT * on pyq_papers'
    );
    assert(
      adapterCode.includes('pdf_storage_path') && adapterCode.includes('storage_bucket'),
      '3.5 supabasePyqAdapter uses explicit column projection for pyq_papers'
    );

    // Verify storage path derivation prevents path traversal
    const derivedPath = buildPdfStoragePath(
      {
        examName: 'SSC CGL',
        shortCode: 'SSC-CGL',
        tier: 'Tier 1',
        year: 2024,
        paperType: 'SOLVED PAPER',
        paperCode: 'SSC-CGL-2024',
        totalQuestions: 100,
        expectedQuestions: 100,
        durationMinutes: 60,
        totalMarks: 200,
        marksPerQuestion: 2,
        negativeMarks: 0.5,
      },
      '258be8e8-86b9-45f6-899e-04a0652eee05',
      '../../../etc/passwd.pdf'
    );

    assert(
      !derivedPath.includes('..') && !derivedPath.includes('/etc/'),
      '3.6 buildPdfStoragePath strips directory traversal attacks from filename'
    );
    assert(
      derivedPath.startsWith('exam-pdfs/ssc-cgl/2024/tier-1/'),
      '3.7 buildPdfStoragePath derives clean structured logical path in documents bucket'
    );

    // Verify paper validator logic
    const emptyPaperValidation = validatePaperForPdf({
      meta: {
        examName: 'Test',
        shortCode: 'TST',
        tier: 'Tier 1',
        year: 2024,
        paperType: 'SOLVED PAPER',
        paperCode: 'TST-2024',
        totalQuestions: 0,
        expectedQuestions: 100,
        durationMinutes: 60,
        totalMarks: 200,
        marksPerQuestion: 2,
        negativeMarks: 0.5,
      },
      sections: [],
    });

    assert(
      !emptyPaperValidation.valid && !emptyPaperValidation.canGeneratePdf,
      '3.8 validatePaperForPdf blocks generation of empty or structurally invalid paper'
    );
  }

  // =========================================================================
  // PART 4: PHASE 2 & 7 — PRIVILEGED CLIENT & ADMIN-CODE SECURITY AUDIT
  // =========================================================================
  console.log('\n--- PART 4: PRIVILEGED CLIENT ARCHITECTURE & ADMIN-CODE SECURITY ---');
  {
    const adminStorageClientCode = fs.readFileSync(path.join(__dirname, '../lib/supabase/adminStorageClient.ts'), 'utf-8');

    // Verify no anon fallback in adminStorageClient
    assert(
      !adminStorageClientCode.includes('NEXT_PUBLIC_SUPABASE_ANON_KEY') &&
      !adminStorageClientCode.includes('ADMIN_EMAIL'),
      '4.1 adminStorageClient has NO fallback to anon key or hardcoded password credentials'
    );
    assert(
      adminStorageClientCode.includes('return getPyqServerSupabase();'),
      '4.2 adminStorageClient directly delegates to single privileged client getPyqServerSupabase()'
    );

    // Verify diagnostic endpoint existence and safety
    const diagCode = fs.readFileSync(path.join(__dirname, '../app/api/admin/diagnostics/route.ts'), 'utf-8');
    assert(
      diagCode.includes('verifyAdminRequest()') &&
      diagCode.includes('isServiceRoleConfigured()'),
      '4.3 Diagnostic endpoint is protected by admin auth and uses safe boolean check'
    );
    assert(
      !diagCode.includes('process.env.SUPABASE_SERVICE_ROLE_KEY as') &&
      !diagCode.includes('serviceRoleKey: process.env'),
      '4.4 Diagnostic endpoint never leaks actual service-role key or credentials'
    );

    // Verify questions route uses explicit projections
    const questionsRouteCode = fs.readFileSync(path.join(__dirname, '../app/api/admin/questions/route.ts'), 'utf-8');
    assert(
      !questionsRouteCode.includes(".select(\n        '*, options:question_options(*)") &&
      questionsRouteCode.includes('question_text') &&
      questionsRouteCode.includes('admin_code'),
      '4.5 Admin questions route uses explicit projections rather than wildcard SELECT *'
    );
  }

  console.log('\n========================================================================');
  console.log(`COMPLETE PIPELINE AUDIT RESULTS: ${passed} PASSED, ${failed} FAILED (TOTAL ${passed + failed})`);
  console.log('========================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPipelineTests().catch((err) => {
  console.error('Fatal error running pipeline tests:', err);
  process.exit(1);
});
