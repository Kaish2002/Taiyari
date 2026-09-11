import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

// Load .env.local
const envPath = path.join(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  for (const line of envContent.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const [k, ...v] = trimmed.split('=');
    if (k && v.length > 0 && !process.env[k.trim()]) {
      process.env[k.trim()] = v.join('=').trim();
    }
  }
}

const BASE_URL = 'http://localhost:3005';
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const adminEmail = process.env.ADMIN_EMAIL!;
const adminPassword = process.env.ADMIN_PASSWORD!;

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

async function runProductionVerification() {
  console.log('\n================================================================================');
  console.log('STARTING LOCAL PRODUCTION-MODE SERVER + LIVE SUPABASE VERIFICATION');
  console.log(`Server URL: ${BASE_URL} (Local production build on live Supabase)`);
  console.log('Remote Vercel deployment status: Deployment Protection active (SSO required)');
  console.log('================================================================================\n');

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);
  const anonClient = createClient(supabaseUrl, supabaseAnonKey);

  // 1. Authenticate Admin via Supabase Auth
  console.log('--- 1. ADMIN AUTHENTICATION ---');
  let authCookie = '';
  let accessToken = '';

  const { data: authData, error: authError } = await anonClient.auth.signInWithPassword({
    email: adminEmail,
    password: adminPassword,
  });

  assert(!authError && !!authData.session, '1.1 Admin authenticated successfully with Supabase Auth', authError?.message);
  if (authData.session) {
    const b64 = 'base64-' + Buffer.from(JSON.stringify(authData.session)).toString('base64');
    authCookie = `sb-fgeynvegdligvuqwprks-auth-token=${b64}`;
  }

  // 2. Importer API Diagnostic GET
  console.log('\n--- 2. PRODUCTION IMPORTER API VERIFICATION ---');
  const getRes = await fetch(`${BASE_URL}/api/admin/questions/import`, {
    headers: {
      Cookie: authCookie,
    },
  });
  assert(getRes.status === 200, `2.1 GET /api/admin/questions/import returns 200 OK (Status: ${getRes.status})`);
  const getData = await getRes.json();
  assert(getData.status === 'ok', '2.2 Importer endpoint responds with status ok');
  assert(getData.serviceRoleConfigured === true, '2.3 Server reports serviceRoleConfigured = true');

  // 3. Import a Small Safe Test Question JSON with guaranteed cleanup via try/finally
  console.log('\n--- 3. PRODUCTION IMPORT EXECUTION (SAFE TEST QUESTION) ---');
  const SSC_CGL_ID = '22222222-2222-2222-2222-222222222201';
  const TIER1_STAGE_ID = '33333333-3333-3333-3333-333333333301';
  const QUANT_SECTION_ID = 'a3469879-1fa7-4289-8572-2a4343b078e2';

  const testQuestionPayload = {
    action: 'import-chunk',
    target: 'bank',
    duplicate_strategy: 'overwrite',
    target_config: {
      exam_id: SSC_CGL_ID,
      stage_id: TIER1_STAGE_ID,
      difficulty: 'easy',
      source: 'Production Verification Test',
    },
    chunk: [
      {
        row_number: 1,
        question_text: 'PROD_E2E_TEST: What is the value of 15% of 240?',
        option_a: '32',
        option_b: '36',
        option_c: '40',
        option_d: '42',
        options: [
          { option_key: 'A', option_text: '32', is_correct: false },
          { option_key: 'B', option_text: '36', is_correct: true },
          { option_key: 'C', option_text: '40', is_correct: false },
          { option_key: 'D', option_text: '42', is_correct: false },
        ],
        correct_option: 'B',
        explanation: '15% of 240 = 0.15 * 240 = 36.',
        difficulty: 'easy',
        section_name: 'Quantitative Aptitude',
      },
    ],
  };

  let testQuestionId: string | undefined;

  try {
    const importRes = await fetch(`${BASE_URL}/api/admin/questions/import`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: authCookie,
      },
      body: JSON.stringify(testQuestionPayload),
    });

    const importResult = await importRes.json();
    assert(importRes.status === 200, `3.1 POST /api/admin/questions/import returns 200 (Status: ${importRes.status})`);
    assert(importResult.successful === 1, `3.2 Imported exactly 1 test question (Actual: ${importResult.successful})`);
    assert((importResult.createdQuestionIds || []).length === 1, '3.3 Inserted question ID returned in response');

    testQuestionId = importResult.createdQuestionIds?.[0];

    // 4. Verify Question in Question Bank & Correct Taxonomy
    console.log('\n--- 4. QUESTION BANK APPEARANCE & TAXONOMY VERIFICATION ---');
    if (testQuestionId) {
      const { data: qRow, error: qErr } = await adminClient
        .from('questions')
        .select('id, admin_code, question_text, exam_id, section_id, difficulty, status, origin_type')
        .eq('id', testQuestionId)
        .single();

      assert(!qErr && !!qRow, '4.1 Imported question found in database', qErr?.message);
      if (qRow) {
        assert(qRow.admin_code?.startsWith('A'), `4.2 Permanent sequential A-code generated: ${qRow.admin_code}`);
        assert(qRow.exam_id === SSC_CGL_ID, '4.3 Correct exam_id assigned (SSC CGL)');
        assert(qRow.section_id === QUANT_SECTION_ID, `4.4 Section name resolved dynamically to Quantitative Aptitude (Section ID: ${qRow.section_id})`);
        assert(qRow.status === 'published', '4.5 Status is published');
        assert(qRow.origin_type === 'imported', '4.6 Origin type is imported');
      }
    }

    // 5. Verify Student Practice Discoverability of the Newly Imported Question
    console.log('\n--- 5. PRACTICE DISCOVERABILITY OF IMPORTED QUESTION ---');
    const { data: practiceCheck, error: practiceErr } = await anonClient
      .from('questions')
      .select('id, question_text, section_id, difficulty, status')
      .eq('exam_id', SSC_CGL_ID)
      .eq('section_id', QUANT_SECTION_ID)
      .eq('status', 'published')
      .eq('id', testQuestionId || '');

    assert(!practiceErr && (practiceCheck || []).length === 1, '5.1 Student Practice query discovers the newly imported question via anon client');

    // 6. Verify Full 10-Question Student Practice Drill
    console.log('\n--- 6. STUDENT PRACTICE 10-QUESTION DRILL VERIFICATION ---');
    console.log('Selection: SSC CGL -> Tier 1 -> Quantitative Aptitude -> Entire Section -> All Difficulties -> 10 Questions');

    const { data: drillQuestions, error: drillErr } = await anonClient
      .from('questions')
      .select(`
        id,
        question_text,
        explanation,
        correct_option,
        difficulty,
        marks,
        negative_marks,
        section_id,
        options:question_options (
          id,
          option_key,
          option_text,
          is_correct
        )
      `)
      .eq('exam_id', SSC_CGL_ID)
      .eq('section_id', QUANT_SECTION_ID)
      .eq('status', 'published')
      .limit(10);

    assert(!drillErr, '6.1 Practice drill query executes without error', drillErr?.message);
    assert((drillQuestions || []).length === 10, `6.2 Exactly 10 real questions returned (Actual: ${drillQuestions?.length})`);

    if (drillQuestions && drillQuestions.length === 10) {
      const allHaveOptions = drillQuestions.every(q => (q.options || []).length >= 4);
      assert(allHaveOptions, '6.3 Every returned question has complete options (A, B, C, D)');
      const allMatchSection = drillQuestions.every(q => q.section_id === QUANT_SECTION_ID);
      assert(allMatchSection, '6.4 All 10 questions strictly belong to Quantitative Aptitude');
      const allHaveExplanations = drillQuestions.every(q => q.explanation && q.explanation.length > 0);
      assert(allHaveExplanations, '6.5 All 10 questions have full explanations');
    }

    // 7. Security Verification: SUPABASE_SERVICE_ROLE_KEY
    console.log('\n--- 7. SECURITY AUDIT: SERVICE ROLE KEY PROTECTION ---');
    assert(!process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY, '7.1 No NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY exists');
    const serviceKeyPrefix = supabaseServiceKey.slice(0, 10);
    assert(!JSON.stringify(getData).includes(serviceKeyPrefix), '7.2 Importer GET response does not contain secret key');
    assert(!JSON.stringify(importResult).includes(serviceKeyPrefix), '7.3 Importer POST response does not contain secret key');

    // Diagnostics endpoint check
    const diagRes = await fetch(`${BASE_URL}/api/admin/diagnostics`, {
      headers: { Cookie: authCookie },
    });
    if (diagRes.status === 200) {
      const diagData = await diagRes.json();
      assert(!JSON.stringify(diagData).includes(serviceKeyPrefix), '7.4 Diagnostics response does not expose service-role secret');
    }
  } finally {
    // 8. Clean up Test Question to preserve pristine production data
    console.log('\n--- 8. TEST CLEANUP (GUARANTEED VIA FINALLY) ---');
    if (testQuestionId) {
      await adminClient.from('question_options').delete().eq('question_id', testQuestionId);
      const { error: delErr } = await adminClient.from('questions').delete().eq('id', testQuestionId);
      assert(!delErr, '8.1 Safe test question cleaned up from database', delErr?.message);
    } else {
      console.log('8.1 No test question ID to clean up.');
    }
  }

  console.log('\n================================================================================');
  console.log(`VERIFICATION COMPLETE: ${passed} PASSED, ${failed} FAILED (TOTAL: ${passed + failed})`);
  console.log('================================================================================\n');

  if (failed > 0) process.exit(1);
}

runProductionVerification().catch((err) => {
  console.error('Fatal error in production verification:', err);
  process.exit(1);
});
