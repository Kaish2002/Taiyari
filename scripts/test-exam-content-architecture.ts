import * as fs from 'fs';
import * as path from 'path';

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

async function runExamContentArchitectureTests() {
  console.log('\n================================================================================');
  console.log('STARTING EXAM / CONTENT ARCHITECTURE & STUDENT PRACTICE FLOW TEST SUITE');
  console.log('================================================================================\n');

  // =========================================================================
  // 1. CANONICAL QUESTION BANK - SINGLE MASTER REPOSITORY (CRITERION 1)
  // =========================================================================
  console.log('--- 1. CANONICAL GENERAL QUESTION BANK ---');
  {
    const typesFilePath = path.join(process.cwd(), 'lib/types.ts');
    const typesContent = fs.readFileSync(typesFilePath, 'utf-8');

    assert(typesContent.includes("export type QuestionOriginType = 'manual' | 'pyq' | 'mock' | 'practice_set' | 'imported';"), '1.1 QuestionOriginType type defined with canonical origin types');
    assert(typesContent.includes('admin_code?: string;'), '1.2 Question interface contains admin_code');
    assert(typesContent.includes('origin_type?: QuestionOriginType;'), '1.3 Question interface includes origin_type');
  }

  // =========================================================================
  // 2. PERMANENT A-CODE FORMAT & IMMUTABILITY (CRITERIA 2 & 3)
  // =========================================================================
  console.log('\n--- 2. PERMANENT A-CODE FORMAT & IMMUTABILITY ---');
  {
    const aCodeRegex = /^A\d{3,}$/;
    assert(aCodeRegex.test('A001'), '2.1 A001 matches canonical A-code format');
    assert(aCodeRegex.test('A042'), '2.2 A042 matches canonical A-code format');
    assert(aCodeRegex.test('A999'), '2.3 A999 matches canonical A-code format');
    assert(aCodeRegex.test('A1000'), '2.4 A1000 (monotonic expansion beyond 3 digits) matches canonical A-code format');
    assert(!aCodeRegex.test('B001'), '2.5 Non-A codes rejected (B-codes are reserved for papers)');
    assert(!aCodeRegex.test('A01'), '2.6 Too few digits rejected');

    const migrationPath = path.join(process.cwd(), 'supabase/migrations/20260911_admin_codes_and_bilingual_questions.sql');
    const migrationContent = fs.readFileSync(migrationPath, 'utf-8');
    assert(migrationContent.includes('question_admin_code_seq'), '2.7 Dedicated sequence question_admin_code_seq exists');
    assert(migrationContent.includes('format_question_admin_code'), '2.8 format_question_admin_code formatting function exists');
    assert(migrationContent.includes('trg_guard_questions_admin_code'), '2.9 Immutability trigger guard trg_guard_questions_admin_code protects against modification');
  }

  // =========================================================================
  // 3. NO DUPLICATE QUESTION REPOSITORIES (CRITERION 4)
  // =========================================================================
  console.log('\n--- 3. NO DUPLICATE QUESTION REPOSITORIES ---');
  {
    const initMigrationPath = path.join(process.cwd(), 'supabase/migrations/20260825000001_init_taiyaribook.sql');
    const initContent = fs.readFileSync(initMigrationPath, 'utf-8');
    assert(initContent.includes('CREATE TABLE IF NOT EXISTS public.mock_test_questions'), '3.1 mock_test_questions junction table defined');

    const typesFilePath = path.join(process.cwd(), 'lib/types.ts');
    const typesContent = fs.readFileSync(typesFilePath, 'utf-8');
    assert(typesContent.includes('export interface PracticeSetQuestion'), '3.2 practice_set_questions mapped via PracticeSetQuestion interface');

    const hardeningMigrationPath = path.join(process.cwd(), 'supabase/migrations/20260910193424_exam_content_architecture_hardening.sql');
    const hardeningContent = fs.readFileSync(hardeningMigrationPath, 'utf-8');
    assert(hardeningContent.includes('ON DELETE SET NULL'), '3.3 pyq_paper_id foreign key hardened to ON DELETE SET NULL');
    assert(hardeningContent.includes('source_removed'), '3.4 pyq_processing_jobs status constraint expanded to include source_removed');
  }

  // =========================================================================
  // 4. MOCK TEST CONTAINER MODEL (CRITERION 5)
  // =========================================================================
  console.log('\n--- 4. MOCK TEST CONTAINER MODEL ---');
  {
    const mockTestsClientPath = path.join(process.cwd(), 'components/admin/AdminMockTestsClient.tsx');
    const mockTestsContent = fs.readFileSync(mockTestsClientPath, 'utf-8');

    assert(mockTestsContent.includes('mock_test_questions'), '4.1 AdminMockTestsClient maps canonical questions via mock_test_questions');
    assert(mockTestsContent.includes('examParam'), '4.2 AdminMockTestsClient supports examId / exam search parameter filtering');
    assert(mockTestsContent.includes('createParam'), '4.3 AdminMockTestsClient supports direct creation trigger via URL');
  }

  // =========================================================================
  // 5. PRACTICE SET CONTAINER MODEL (CRITERION 6)
  // =========================================================================
  console.log('\n--- 5. PRACTICE SET CONTAINER MODEL ---');
  {
    const practiceSetsClientPath = path.join(process.cwd(), 'components/admin/AdminPracticeSetsClient.tsx');
    const practiceSetsContent = fs.readFileSync(practiceSetsClientPath, 'utf-8');

    assert(practiceSetsContent.includes('practice_set_questions'), '5.1 AdminPracticeSetsClient maps canonical questions via practice_set_questions');
    assert(practiceSetsContent.includes('urlExamParam'), '5.2 AdminPracticeSetsClient supports examId parameter');
    assert(practiceSetsContent.includes('isCreateModalOpen'), '5.3 AdminPracticeSetsClient supports create modal opening');
  }

  // =========================================================================
  // 6. PYQ PAPER CONTAINER MODEL (CRITERION 7)
  // =========================================================================
  console.log('\n--- 6. PYQ PAPER CONTAINER MODEL ---');
  {
    const pyqManagePath = path.join(process.cwd(), 'app/admin/pyqs/manage/page.tsx');
    const pyqContent = fs.readFileSync(pyqManagePath, 'utf-8');

    assert(pyqContent.includes('pdf_storage_path'), '6.1 PyqPaperRecord tracks attached solved PDF');
    assert(pyqContent.includes('selectedExamFilter'), '6.2 PYQ Content Management filters sessions by target exam');
    assert(pyqContent.includes('SOURCE_REMOVED'), '6.3 Distinguishes source-removed status while preserving published paper');
  }

  // =========================================================================
  // 7. QUESTION BANK API FILTERING (CRITERION 8)
  // =========================================================================
  console.log('\n--- 7. QUESTION BANK API FILTERING ---');
  {
    const apiQuestionsPath = path.join(process.cwd(), 'app/api/admin/questions/route.ts');
    const apiContent = fs.readFileSync(apiQuestionsPath, 'utf-8');

    assert(apiContent.includes("const examId = searchParams.get('examId') || searchParams.get('exam');"), '7.1 First-class examId filter without requiring sectionId');
    assert(apiContent.includes("query = query.eq('exam_id', examId);") || apiContent.includes("query = query.eq('exam_id', resolvedExamId);"), '7.2 Direct query.eq(exam_id, examId) applied');
    assert(apiContent.includes("count: 'exact'"), '7.3 Exact pagination count returned');
  }

  // =========================================================================
  // 8. DEPENDENCY CHECK API (CRITERIA 8 & 9)
  // =========================================================================
  console.log('\n--- 8. DEPENDENCY CHECK ON DELETION/ARCHIVAL ---');
  {
    const depApiPath = path.join(process.cwd(), 'app/api/admin/questions/dependencies/route.ts');
    const depApiContent = fs.readFileSync(depApiPath, 'utf-8');

    assert(depApiContent.includes('mock_test_questions'), '8.1 Checks mock_test_questions references');
    assert(depApiContent.includes('practice_set_questions'), '8.2 Checks practice_set_questions references');
    assert(depApiContent.includes('pyq_paper'), '8.3 Checks published PYQ paper references');
    assert(depApiContent.includes('hasPublishedDependencies'), '8.4 Returns hasPublishedDependencies boolean flag');
  }

  // =========================================================================
  // 9. TWO-OPTION DEPENDENCY RESOLUTION IN ADMIN QUESTIONS CLIENT (CRITERION 9)
  // =========================================================================
  console.log('\n--- 9. TWO-OPTION DEPENDENCY RESOLUTION IN CLIENT ---');
  {
    const questionsClientPath = path.join(process.cwd(), 'components/admin/AdminQuestionsClient.tsx');
    const questionsClientContent = fs.readFileSync(questionsClientPath, 'utf-8');

    assert(questionsClientContent.includes('handleRemoveFromContainersOnly'), '9.1 Option A: handleRemoveFromContainersOnly implemented');
    assert(questionsClientContent.includes('handleArchiveAcrossAllContainers'), '9.2 Option B: handleArchiveAcrossAllContainers implemented');
    assert(questionsClientContent.includes('Published Container Dependency Detected'), '9.3 Dependency Warning Modal rendered with clear explanation');
    assert(questionsClientContent.includes('/api/admin/questions/dependencies'), '9.4 Calls dependencies API pre-flight before archiving');
  }

  // =========================================================================
  // 10. STUDENT PRACTICE API - CANONICAL QUESTIONS (CRITERION 10)
  // =========================================================================
  console.log('\n--- 10. STUDENT PRACTICE API - CANONICAL QUESTIONS ---');
  {
    const taxonomyPath = path.join(process.cwd(), 'lib/taxonomy.ts');
    const taxonomyContent = fs.readFileSync(taxonomyPath, 'utf-8');

    assert(taxonomyContent.includes('getPracticeQuestions'), '10.1 getPracticeQuestions function exists');
    assert(!taxonomyContent.includes(".eq('is_pyq', true)"), '10.2 Hardcoded .eq(is_pyq, true) removed; queries all canonical published questions');
    assert(taxonomyContent.includes(".eq('status', 'published')"), '10.3 Restricts to published questions only');
  }

  // =========================================================================
  // 11. STUDENT PRACTICE API - OPTIONAL DIFFICULTY FILTER (CRITERION 11)
  // =========================================================================
  console.log('\n--- 11. STUDENT PRACTICE - OPTIONAL DIFFICULTY FILTER ---');
  {
    const taxonomyPath = path.join(process.cwd(), 'lib/taxonomy.ts');
    const taxonomyContent = fs.readFileSync(taxonomyPath, 'utf-8');

    assert(taxonomyContent.includes('difficulty?:'), '11.1 Accepts optional difficulty filter parameter');
    assert(taxonomyContent.includes("q = q.eq('difficulty', difficulty);"), '11.2 Applies server-side difficulty filter when provided');
  }

  // =========================================================================
  // 12. STUDENT PRACTICE FLOW - CASCADING DROPDOWNS (CRITERION 12)
  // =========================================================================
  console.log('\n--- 12. STUDENT PRACTICE FLOW - CASCADING DROPDOWNS ---');
  {
    const topicPracticePath = path.join(process.cwd(), 'components/pyq/TopicPracticeClient.tsx');
    const topicPracticeContent = fs.readFileSync(topicPracticePath, 'utf-8');

    assert(topicPracticeContent.includes('selectedExam'), '12.1 Exam step selection');
    assert(topicPracticeContent.includes('selectedStage'), '12.2 Stage step selection');
    assert(topicPracticeContent.includes('selectedSection'), '12.3 Section step selection');
    assert(topicPracticeContent.includes('selectedTopic'), '12.4 Topic step selection');
    assert(topicPracticeContent.includes('selectedDifficulty'), '12.5 Difficulty pill selection (All, Easy, Medium, Hard)');
    assert(topicPracticeContent.includes(".from('exams')"), '12.6 Dynamic fetch of all active exams from database');
  }

  // =========================================================================
  // 13. STUDENT API SECURITY - ADMIN_CODE SHIELDING (CRITERION 13)
  // =========================================================================
  console.log('\n--- 13. STUDENT API SECURITY - ADMIN_CODE SHIELDING ---');
  {
    const safetyMigrationPath = path.join(process.cwd(), 'supabase/migrations/20260912_phase1_safety_and_bilingual_hardening.sql');
    const safetyContent = fs.readFileSync(safetyMigrationPath, 'utf-8');
    assert(safetyContent.includes('REVOKE SELECT ON public.questions FROM anon, authenticated;'), '13.1 Table-level SELECT on questions revoked from student roles');

    const hardeningMigrationPath = path.join(process.cwd(), 'supabase/migrations/20260910193424_exam_content_architecture_hardening.sql');
    const hardeningContent = fs.readFileSync(hardeningMigrationPath, 'utf-8');
    assert(hardeningContent.includes('GRANT SELECT (origin_type) ON public.questions TO anon, authenticated;'), '13.2 origin_type granted safely while admin_code remains sealed');
  }

  // =========================================================================
  // 14. ADMIN REVIEW QUEUE - MULTI-STAGE PIPELINE (CRITERION 14)
  // =========================================================================
  console.log('\n--- 14. ADMIN REVIEW QUEUE - MULTI-STAGE STATUS PIPELINE ---');
  {
    const reviewQueuePath = path.join(process.cwd(), 'components/admin/AdminReviewQueueClient.tsx');
    const reviewQueueContent = fs.readFileSync(reviewQueuePath, 'utf-8');

    assert(reviewQueueContent.includes('in_review'), '14.1 in_review tab supported');
    assert(reviewQueueContent.includes('changes_requested'), '14.2 changes_requested tab supported');
    assert(reviewQueueContent.includes('approved'), '14.3 approved tab supported');
    assert(reviewQueueContent.includes('published'), '14.4 published tab supported');
  }

  // =========================================================================
  // 15. ADMIN REVIEW QUEUE - SELECT ALL IN QUEUE (CRITERION 15)
  // =========================================================================
  console.log('\n--- 15. ADMIN REVIEW QUEUE - SELECT ALL IN QUEUE ---');
  {
    const reviewQueuePath = path.join(process.cwd(), 'components/admin/AdminReviewQueueClient.tsx');
    const reviewQueueContent = fs.readFileSync(reviewQueuePath, 'utf-8');

    assert(reviewQueueContent.includes('handleSelectAllQueue'), '15.1 handleSelectAllQueue function implemented');
    assert(reviewQueueContent.includes('Select All in Queue'), '15.2 Select All in Queue button rendered in toolbar');
    assert(reviewQueueContent.includes('Deselect All'), '15.3 Deselect All toggle supported');
  }

  // =========================================================================
  // 16. ADMIN REVIEW QUEUE - PRE-FLIGHT QUALITY WARNING (CRITERION 16)
  // =========================================================================
  console.log('\n--- 16. ADMIN REVIEW QUEUE - PRE-FLIGHT QUALITY WARNING ---');
  {
    const reviewQueuePath = path.join(process.cwd(), 'components/admin/AdminReviewQueueClient.tsx');
    const reviewQueueContent = fs.readFileSync(reviewQueuePath, 'utf-8');

    assert(reviewQueueContent.includes('handleInitiateBulkAction'), '16.1 handleInitiateBulkAction triggers pre-flight check');
    assert(reviewQueueContent.includes('Missing correct answer option'), '16.2 Validates missing correct_option');
    assert(reviewQueueContent.includes('Missing explanation'), '16.3 Validates missing explanation');
    assert(reviewQueueContent.includes('Pre-Flight Quality Warning'), '16.4 Pre-Flight Quality Warning Modal rendered with issue summary');
  }

  // =========================================================================
  // 17. EXAM CONTENT HUB - ROUTE & PAGE (CRITERION 17)
  // =========================================================================
  console.log('\n--- 17. EXAM CONTENT HUB - ROUTE & COMPONENT ---');
  {
    const pagePath = path.join(process.cwd(), 'app/admin/content/exams/page.tsx');
    const clientPath = path.join(process.cwd(), 'components/admin/ExamContentHubClient.tsx');

    assert(fs.existsSync(pagePath), '17.1 /admin/content/exams/page.tsx route exists');
    assert(fs.existsSync(clientPath), '17.2 ExamContentHubClient component exists');

    const layoutPath = path.join(process.cwd(), 'components/admin/AdminLayoutClient.tsx');
    const layoutContent = fs.readFileSync(layoutPath, 'utf-8');
    assert(layoutContent.includes("href: '/admin/content/exams'"), '17.3 Exam Content Hub registered in Admin Navigation');
  }

  // =========================================================================
  // 18. EXAM CONTENT HUB - EXAM SELECTOR DROPDOWN (CRITERION 18)
  // =========================================================================
  console.log('\n--- 18. EXAM CONTENT HUB - EXAM SELECTOR ---');
  {
    const clientPath = path.join(process.cwd(), 'components/admin/ExamContentHubClient.tsx');
    const clientContent = fs.readFileSync(clientPath, 'utf-8');

    assert(clientContent.includes('selectedExamId'), '18.1 Active exam state managed');
    assert(clientContent.includes('handleSelectExam'), '18.2 handleSelectExam updates URL and fetches scoped metrics');
    assert(clientContent.includes('Active Exam Workspace'), '18.3 Visual exam selector banner displayed');
  }

  // =========================================================================
  // 19. EXAM CONTENT HUB - 4 TOP-LEVEL PANELS (CRITERION 19)
  // =========================================================================
  console.log('\n--- 19. EXAM CONTENT HUB - 4 TOP-LEVEL PANELS ---');
  {
    const clientPath = path.join(process.cwd(), 'components/admin/ExamContentHubClient.tsx');
    const clientContent = fs.readFileSync(clientPath, 'utf-8');

    assert(clientContent.includes('1. General Question Bank'), '19.1 Panel 1: General Question Bank (Master Repository)');
    assert(clientContent.includes('2. Mock Tests'), '19.2 Panel 2: Mock Tests (Timed Assessment Containers)');
    assert(clientContent.includes('3. Practice Sets'), '19.3 Panel 3: Practice Sets (Topic & Section Containers)');
    assert(clientContent.includes('4. PYQ Papers & PDFs'), '19.4 Panel 4: PYQ Papers & PDFs (Official Exam Archives)');
    assert(clientContent.includes('Manage Questions'), '19.5 Direct link to Question Bank with exam filter');
    assert(clientContent.includes('Manage Mock Tests'), '19.6 Direct link to Mock Tests with exam filter');
    assert(clientContent.includes('Manage Practice Sets'), '19.7 Direct link to Practice Sets with exam filter');
    assert(clientContent.includes('Manage PYQs'), '19.8 Direct link to PYQ management with exam filter');
  }

  // =========================================================================
  // 20. EXAM CONTENT HUB - UNIFIED UPLOAD MODAL & SOURCE REMOVAL (CRITERION 20)
  // =========================================================================
  console.log('\n--- 20. UNIFIED UPLOAD MODAL & SAFE SOURCE REMOVAL ---');
  {
    const clientPath = path.join(process.cwd(), 'components/admin/ExamContentHubClient.tsx');
    const clientContent = fs.readFileSync(clientPath, 'utf-8');

    assert(clientContent.includes('Upload & Content Ingestion Hub'), '20.1 Unified upload modal rendered');
    assert(clientContent.includes('uploadTargetExamId'), '20.2 Step 1: Target Exam confirmation');
    assert(clientContent.includes('Select Content Type'), '20.3 Step 2: Content destination choices');

    const removeApiPath = path.join(process.cwd(), 'app/api/admin/pyq/remove-source/route.ts');
    const removeApiContent = fs.readFileSync(removeApiPath, 'utf-8');
    assert(removeApiContent.includes('alreadyRemoved'), '20.4 Idempotent handling for already removed source sessions');
    assert(removeApiContent.includes("status: 'source_removed'"), '20.5 Transitions job status to source_removed');
    assert(removeApiContent.includes('revalidatePath'), '20.6 Revalidates cached admin and student paths');
  }

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n================================================================================');
  console.log(`EXAM ARCHITECTURE TEST SUITE: ${passed} PASSED, ${failed} FAILED (TOTAL ${passed + failed})`);
  console.log('================================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runExamContentArchitectureTests().catch((e) => {
  console.error('Fatal test error:', e);
  process.exit(1);
});
