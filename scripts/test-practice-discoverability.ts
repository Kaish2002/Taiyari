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

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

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

async function runPracticeDiscoverabilitySuite() {
  console.log('\n================================================================================');
  console.log('STARTING PRACTICE DISCOVERABILITY & CONTENT HUB HEALTH TEST SUITE');
  console.log('================================================================================\n');

  // Supabase clients: Anon (Student / Public) and Service Role (Admin verification)
  const anonClient = createClient(supabaseUrl, supabaseAnonKey);
  const adminClient = createClient(supabaseUrl, supabaseServiceKey);

  const { data: cglExam } = await anonClient.from('exams').select('id').eq('slug', 'ssc-cgl').single();
  const SSC_CGL_ID = cglExam?.id || '22222222-2222-2222-2222-222222222201';
  const QUANT_SECTION_ID = 'a3469879-1fa7-4289-8572-2a4343b078e2';
  const REASONING_SECTION_ID = 'baf509ed-853a-4cd7-a7a5-fb37d3da793b';
  const GA_SECTION_ID = 'b43611ad-7079-4422-bb30-4f377ab7ddab';
  const ENGLISH_SECTION_ID = 'adccb64d-fb1e-4ac7-b4b1-8c1578311f91';

  // =========================================================================
  // 1. PRACTICE QUESTION VISIBILITY & DISCOVERABILITY (CRITERION 1)
  // =========================================================================
  console.log('--- 1. PRACTICE QUESTION VISIBILITY (STUDENT ANON ROLE) ---');
  {
    // Test 1.1: Query 10 practice questions for SSC CGL Tier 1 Quantitative Aptitude
    const { data: quantQuestions, error: quantErr, count: quantCount } = await anonClient
      .from('questions')
      .select('id, question_text, options:question_options(id, option_key, option_text), correct_option, difficulty, status, section_id, exam_id', { count: 'exact' })
      .eq('exam_id', SSC_CGL_ID)
      .eq('section_id', QUANT_SECTION_ID)
      .eq('status', 'published')
      .limit(10);

    assert(!quantErr, '1.1 Quantitative Aptitude query succeeds without error', quantErr?.message);
    assert((quantCount || 0) >= 10, `1.2 Quantitative Aptitude total available pool >= 10 (Actual: ${quantCount})`);
    assert((quantQuestions?.length || 0) === 10, `1.3 Returns full batch of 10 practice questions (Actual: ${quantQuestions?.length})`);

    // Verify all returned questions are published and belong to quantitative aptitude
    const allPublished = (quantQuestions || []).every((q) => q.status === 'published');
    const allCorrectSection = (quantQuestions || []).every((q) => q.section_id === QUANT_SECTION_ID);
    assert(allPublished, '1.4 All returned practice questions have status = published');
    assert(allCorrectSection, '1.5 All returned questions match Quantitative Aptitude section_id');

    // Test 1.6: Verify other SSC CGL sections also have >= 10 questions
    const [reasoningRes, gaRes, engRes] = await Promise.all([
      anonClient.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', SSC_CGL_ID).eq('section_id', REASONING_SECTION_ID).eq('status', 'published'),
      anonClient.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', SSC_CGL_ID).eq('section_id', GA_SECTION_ID).eq('status', 'published'),
      anonClient.from('questions').select('id', { count: 'exact', head: true }).eq('exam_id', SSC_CGL_ID).eq('section_id', ENGLISH_SECTION_ID).eq('status', 'published'),
    ]);

    assert((reasoningRes.count || 0) >= 10, `1.6 Reasoning section question pool >= 10 (Actual: ${reasoningRes.count})`);
    assert((gaRes.count || 0) >= 10, `1.7 General Awareness section question pool >= 10 (Actual: ${gaRes.count})`);
    assert((engRes.count || 0) >= 10, `1.8 English Comprehension section question pool >= 10 (Actual: ${engRes.count})`);

    const totalCglPublished = (quantCount || 0) + (reasoningRes.count || 0) + (gaRes.count || 0) + (engRes.count || 0);
    assert(totalCglPublished >= 100, `1.9 Total SSC CGL Tier 1 question pool across sections >= 100 (Actual: ${totalCglPublished})`);
  }

  // =========================================================================
  // 2. POSTGREST 401 UNAUTHORIZED PREVENTION ON CLIENT STATS (CRITERION 2)
  // =========================================================================
  console.log('\n--- 2. ELIMINATION OF 401 UNAUTHORIZED IN CLIENT QUERIES ---');
  {
    // A SELECT * on questions with anon client would fail with 401 because admin_code is revoked
    const { data: starData, error: starErr } = await anonClient
      .from('questions')
      .select('*', { count: 'exact', head: true })
      .eq('exam_id', SSC_CGL_ID);

    assert(!!starErr, '2.1 PostgREST correctly rejects select(*) from anon due to admin_code protection');

    // But select('id', { count: 'exact', head: true }) succeeds cleanly with 200 OK!
    const { count: idCount, error: idErr } = await anonClient
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('exam_id', SSC_CGL_ID);

    assert(!idErr, '2.2 select(id, { count: exact, head: true }) succeeds without 401 Unauthorized', idErr?.message);
    assert((idCount || 0) >= 100, `2.3 General Question Bank count is accurate (Actual: ${idCount})`);

    // Verify getQuestionBankStats logic in lib/taxonomy.ts
    const taxonomyFile = fs.readFileSync(path.join(process.cwd(), 'lib/taxonomy.ts'), 'utf-8');
    assert(taxonomyFile.includes('export async function getQuestionBankStats'), '2.4 getQuestionBankStats exported in lib/taxonomy.ts');
    assert(taxonomyFile.includes("select('id', { count: 'exact', head: true })"), '2.5 getQuestionBankStats uses safe select(id, count: exact)');
    assert(taxonomyFile.includes('getPracticeEligibleCount'), '2.6 getPracticeEligibleCount exported in lib/taxonomy.ts');

    // Live counts
    const { count: publishedCount } = await anonClient
      .from('questions')
      .select('id', { count: 'exact', head: true })
      .eq('exam_id', SSC_CGL_ID)
      .eq('status', 'published');
    assert((publishedCount || 0) >= 100, `2.7 Live published questions count >= 100 (Actual: ${publishedCount})`);
  }

  // =========================================================================
  // 3. EXAM ISOLATION & DIFFICULTY FILTERING (CRITERION 3)
  // =========================================================================
  console.log('\n--- 3. EXAM ISOLATION & DIFFICULTY FILTERING ---');
  {
    // Query SSC CGL
    const { data: sscQs } = await anonClient
      .from('questions')
      .select('exam_id')
      .eq('exam_id', SSC_CGL_ID)
      .limit(20);

    const allSsc = (sscQs || []).every((q) => q.exam_id === SSC_CGL_ID);
    assert(allSsc, '3.1 SSC CGL query returns only questions belonging to SSC CGL');

    // Difficulty filtering
    const { data: medQs, count: medCount } = await anonClient
      .from('questions')
      .select('id, difficulty', { count: 'exact' })
      .eq('exam_id', SSC_CGL_ID)
      .eq('difficulty', 'medium')
      .limit(10);

    assert((medCount || 0) > 0, `3.2 Difficulty filter returns medium questions (Count: ${medCount})`);
    const allMed = (medQs || []).every((q) => q.difficulty === 'medium');
    assert(allMed, '3.3 Every question in medium difficulty query has difficulty = medium');
  }

  // =========================================================================
  // 4. UNIVERSAL IMPORTER ARCHITECTURE & PAYLOAD RESOLUTION (CRITERION 4)
  // =========================================================================
  console.log('\n--- 4. UNIVERSAL IMPORTER ARCHITECTURE & PAYLOAD RESOLUTION ---');
  {
    const bulkImporterCode = fs.readFileSync(path.join(process.cwd(), 'lib/utils/bulkImporter.ts'), 'utf-8');
    assert(bulkImporterCode.includes("export type ImportTarget = 'bank' | 'practice_set' | 'mock_test' | 'pyq';"), '4.1 ImportTarget includes bank, practice_set, mock_test, and pyq');
    assert(bulkImporterCode.includes('export function detectColumnMappings'), '4.2 detectColumnMappings function exported');
    assert(bulkImporterCode.includes('validateImportRows'), '4.3 validateImportRows function exported');
    assert(bulkImporterCode.includes('export function buildQuestionDbPayload'), '4.4 buildQuestionDbPayload function exported');
    assert(bulkImporterCode.includes('section_resolver?: (nameOrSlug?: string) => string | null;'), '4.5 buildQuestionDbPayload accepts section_resolver callback');

    // API route checks
    const routeCode = fs.readFileSync(path.join(process.cwd(), 'app/api/admin/questions/import/route.ts'), 'utf-8');
    assert(routeCode.includes("examSectionsMap"), '4.6 Import route builds dynamic section resolution map');
    assert(routeCode.includes("target === 'pyq'"), '4.7 Import route supports target = pyq with pyq_papers container creation');
    assert(routeCode.includes("resolveSectionId"), '4.8 Dynamic resolveSectionId applied to each incoming question');
  }

  // =========================================================================
  // 5. ADMIN UX & NAVIGATION MENTAL MODEL (CRITERION 5)
  // =========================================================================
  console.log('\n--- 5. ADMIN UX & NAVIGATION ARCHITECTURE ---');
  {
    const layoutPath = path.join(process.cwd(), 'components/admin/AdminLayoutClient.tsx');
    const layoutContent = fs.readFileSync(layoutPath, 'utf-8');

    assert(layoutContent.includes("name: 'Upload Questions', href: '/admin/questions/import'"), '5.1 Upload Questions registered as primary item in Content Management');
    assert(layoutContent.includes("label: 'Advanced & Specialized Tools'"), '5.2 Advanced & Specialized Tools group segregates specialized tools');
    assert(layoutContent.includes("name: 'Exam Content Hub', href: '/admin/content/exams'"), '5.3 Exam Content Hub moved to Advanced & Specialized Tools');
    assert(layoutContent.includes("name: 'Review Queue', href: '/admin/content/review'"), '5.4 Review Queue under Advanced Tools');
    assert(layoutContent.includes("name: 'PYQ AI Ingestion', href: '/admin/pyqs'"), '5.5 PYQ AI Ingestion under Advanced Tools');

    const hubPath = path.join(process.cwd(), 'components/admin/ExamContentHubClient.tsx');
    const hubContent = fs.readFileSync(hubPath, 'utf-8');

    assert(!hubContent.includes("select('*', { count: 'exact', head: true })"), '5.6 ExamContentHubClient has zero select(*) count queries');
    assert(hubContent.includes("practiceEligible"), '5.7 ExamContentHubClient displays practiceEligible metric');
    assert(hubContent.includes("Upload Questions"), '5.8 ExamContentHubClient displays Upload Questions button');

    const importerPath = path.join(process.cwd(), 'components/admin/UniversalQuestionImporter.tsx');
    const importerContent = fs.readFileSync(importerPath, 'utf-8');

    assert(importerContent.includes("What do you want to upload?"), '5.9 Importer presents clear 3-choice upload type selection');
    assert(importerContent.includes("1. Questions (JSON / CSV)"), '5.10 Option 1: Questions (JSON / CSV)');
    assert(importerContent.includes("2. Questions with Images (ZIP)"), '5.11 Option 2: Questions with Images (ZIP)');
    assert(importerContent.includes("3. PYQ Paper (Previous Year)"), '5.12 Option 3: PYQ Paper (Previous Year)');
    assert(importerContent.includes("isModal"), '5.13 Importer supports both modal and full-page inline layouts');
  }

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n================================================================================');
  console.log(`PRACTICE DISCOVERABILITY TEST SUITE: ${passed} PASSED, ${failed} FAILED (TOTAL ${passed + failed})`);
  console.log('================================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runPracticeDiscoverabilitySuite().catch((e) => {
  console.error('Fatal test error:', e);
  process.exit(1);
});
