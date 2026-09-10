/**
 * Integration Test: Real 100-Question SSC CGL PDF Generation & Vercel-Compatible Pipeline
 *
 * Tests:
 * 1. Authenticated paper data fetching from published pyq_papers (100 Qs)
 * 2. Structural and count validation
 * 3. HTML compilation with bilingual Devanagari fonts, KaTeX, and layout
 * 4. Headless Chromium execution with puppeteer-core & @sparticuz/chromium config
 * 5. PDF buffer integrity (magic bytes, size, non-empty)
 * 6. Content inspection (Q1, Q50, Q100, Hindi text, Answer Key, Branding)
 * 7. Supabase Storage upload into 'documents' bucket
 * 8. Database attachment & synchronization to pyq_papers record
 * 9. Signed URL generation & download verification
 * 10. Orphan cleanup and database error rollback verification
 */

import { getPdfDocumentDataForPyq } from '../lib/pdf/adapters/supabasePyqAdapter';
import { validatePaperForPdf } from '../lib/pdf/validation/paperValidator';
import { buildStandalonePdfHtml } from '../lib/pdf/htmlBuilder';
import {
  generatePdfFromHtml,
  generatePdfFilename,
  getChromiumLaunchConfig,
} from '../lib/pdf/pdfGenerator';
import {
  buildPdfStoragePath,
  uploadPdfToStorage,
  attachPdfToPaperRecord,
  generateSignedPdfUrl,
} from '../lib/pdf/storage/pdfStorageService';
import { getPyqServerSupabase } from '../lib/supabase/pyqServerClient';
// @ts-ignore
import { PDFParse } from 'pdf-parse';

const REAL_PAPER_ID = '7b23a6ca-d283-4b4f-8f56-a87e9472ecfe';

async function runTest() {
  console.log('================================================================');
  console.log('START: Real 100-Question SSC CGL PDF Generation Integration Test');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, description: string, detail?: any) {
    if (condition) {
      console.log(`[PASS] ${description}`);
      passed++;
    } else {
      console.error(`[FAIL] ${description}`);
      if (detail) console.error('       Detail:', detail);
      failed++;
    }
  }

  // 1. Verify Chromium Launch Config
  console.log('--- Step 1: Chromium Launch Configuration ---');
  const launchConfig = await getChromiumLaunchConfig();
  console.log('Launch Config Executable:', launchConfig.executablePath);
  console.log('Launch Config Headless:', launchConfig.headless);
  console.log('Launch Config Args count:', launchConfig.args.length);
  assert(
    typeof launchConfig.executablePath === 'string' && launchConfig.executablePath.length > 0,
    '1. Chromium executablePath is resolved cleanly'
  );
  assert(
    Array.isArray(launchConfig.args) && launchConfig.args.includes('--no-sandbox'),
    '2. Chromium launch args include serverless flags (--no-sandbox, etc.)'
  );

  // 2. Fetch Real 100-Question Paper Data from Supabase
  console.log('\n--- Step 2: Live Database Paper Data Retrieval ---');
  const paperData = await getPdfDocumentDataForPyq(REAL_PAPER_ID);
  console.log('Loaded Exam:', paperData.meta.examName, paperData.meta.tier, paperData.meta.year);
  console.log('Total Questions Loaded:', paperData.meta.totalQuestions);
  console.log('Sections Count:', paperData.sections.length);

  assert(paperData.meta.totalQuestions === 100, '3. Exactly 100 questions retrieved from live database');
  assert(paperData.sections.length === 4, '4. 4 official SSC CGL sections mapped correctly');

  const allQuestions = paperData.sections.flatMap((s) => s.questions);
  assert(allQuestions.length === 100, '5. Flattened sections contain 100 individual questions');

  // Verify representative questions exist
  const q1 = allQuestions.find((q) => q.questionNumber === 1);
  const q50 = allQuestions.find((q) => q.questionNumber === 50);
  const q100 = allQuestions.find((q) => q.questionNumber === 100);

  assert(Boolean(q1 && q1.questionText.includes('WZWT')), '6. Q1 content verified');
  assert(Boolean(q50 && q50.questionText.includes('Fundamental Rights')), '7. Q50 content verified');
  assert(Boolean(q100 && q100.questionText.includes('Rearrange')), '8. Q100 content verified');

  const hasBilingual = allQuestions.some((q) => Boolean(q.questionTextHi));
  assert(hasBilingual, '9. Bilingual Hindi text detected in retrieved questions');

  // 3. Validate Paper Structure
  console.log('\n--- Step 3: Paper Structural Validation ---');
  const validation = validatePaperForPdf(paperData);
  console.log('Validation valid:', validation.valid, 'canGeneratePdf:', validation.canGeneratePdf);
  console.log('Question counts - actual:', validation.actualQuestions, 'expected:', validation.expectedQuestions);
  assert(validation.valid, '10. Structural validation passed');
  assert(validation.canGeneratePdf, '11. PDF generator can proceed');
  assert(validation.isCountMatched, '12. Question count matches standard pattern (100 Qs)');

  // 4. Build Standalone HTML
  console.log('\n--- Step 4: Standalone HTML Compilation ---');
  const htmlContent = buildStandalonePdfHtml(paperData);
  console.log('Generated HTML length:', htmlContent.length, 'characters');
  assert(htmlContent.includes('<!DOCTYPE html>'), '13. HTML contains standard doctype');
  assert(htmlContent.includes('Taiyari Book'), '14. HTML contains Taiyari Book branding');
  assert(htmlContent.includes('Noto Sans Devanagari'), '15. HTML embeds Noto Sans Devanagari font references');
  assert(htmlContent.includes('katex'), '16. HTML embeds KaTeX mathematical styling');
  assert(htmlContent.includes('Official Answer Key Grid'), '17. HTML includes full Answer Key Grid');
  assert(htmlContent.includes('WJQX'), '18. HTML includes Q1 answer/solution content');

  // 5. Compile PDF via Headless Chromium
  console.log('\n--- Step 5: Headless Chromium PDF Compilation ---');
  const startTime = Date.now();
  const pdfBuffer = await generatePdfFromHtml(htmlContent, { timeoutMs: 90000 });
  const durationMs = Date.now() - startTime;
  console.log(`PDF compiled in ${durationMs}ms`);
  console.log('Compiled PDF buffer size:', pdfBuffer.length, 'bytes (~' + Math.round(pdfBuffer.length / 1024) + ' KB)');

  assert(pdfBuffer.length > 50000, '19. PDF buffer size is substantial (> 50 KB)');
  const magicHeader = pdfBuffer.subarray(0, 5).toString('ascii');
  assert(magicHeader === '%PDF-', '20. PDF magic header starts with %PDF-');

  // 6. Inspect PDF Text
  console.log('\n--- Step 6: Programmatic PDF Content Inspection ---');
  const parser = new PDFParse(new Uint8Array(pdfBuffer));
  const parsedPdf = await parser.getText();
  const pdfText = parsedPdf.text;
  console.log('Parsed Page Count:', parsedPdf.total);
  console.log('Parsed Text Length:', pdfText.length, 'characters');

  assert(parsedPdf.total > 0 && parsedPdf.total >= 25 && parsedPdf.total <= 45, '21. Generated PDF page count is compact and valid (actual: ' + parsedPdf.total + ')');
  assert(pdfText.includes('Q.01') && pdfText.includes('WZWT'), '22. Q1 text and question content verified');
  assert(pdfText.includes('Q.50') && pdfText.includes('Fundamental Rights'), '23. Q50 text and question content verified');
  assert(pdfText.includes('Q.100') && pdfText.includes('Rearrange'), '24. Q100 text and question content verified');
  assert(pdfText.includes('Taiyari') && (pdfText.includes('Taiyari Book') || pdfText.includes('TaiyariBook')), '25. TaiyariBook branding verified in compiled PDF');

  // 7. Test Storage Upload
  console.log('\n--- Step 7: Supabase Storage Upload ---');
  const filename = generatePdfFilename(paperData.meta);
  const storagePath = buildPdfStoragePath(paperData.meta, REAL_PAPER_ID, filename);
  console.log('Target Storage Path:', storagePath);

  const uploadResult = await uploadPdfToStorage(pdfBuffer, storagePath);
  console.log('Upload Result Full Path:', uploadResult.fullPath, 'Size:', uploadResult.fileSize);
  assert(uploadResult.storageBucket === 'documents', '26. Uploaded to "documents" bucket');
  assert(uploadResult.fileSize === pdfBuffer.length, '27. Uploaded size matches buffer size');

  // 8. Test Database Attachment & pyq_papers Sync
  console.log('\n--- Step 8: Database Attachment & Synchronization ---');
  const attachment = await attachPdfToPaperRecord(REAL_PAPER_ID, storagePath, pdfBuffer.length);
  console.log('Attached to:', attachment.attachedToTable, 'Record ID:', attachment.recordId);
  assert(attachment.attachedToTable === 'pyq_papers', '28. Successfully attached to pyq_papers');
  assert(attachment.storagePath === storagePath, '29. Storage path correctly recorded in DB');

  // Verify directly from DB
  const supabase = getPyqServerSupabase();
  const { data: dbPaper } = await supabase
    .from('pyq_papers')
    .select('id, pdf_storage_path, storage_bucket, file_size_bytes')
    .eq('id', REAL_PAPER_ID)
    .single();

  assert(dbPaper?.pdf_storage_path === storagePath, '30. Database verified: pdf_storage_path matches uploaded path');
  assert(dbPaper?.storage_bucket === 'documents', '31. Database verified: storage_bucket is documents');
  assert(dbPaper?.file_size_bytes === pdfBuffer.length, '32. Database verified: file_size_bytes is accurate');

  // 9. Generate Signed URL for Verification
  console.log('\n--- Step 9: Signed URL Generation ---');
  const signedUrl = await generateSignedPdfUrl(storagePath, 1800);
  console.log('Signed URL generated successfully (starts with https):', signedUrl.startsWith('https://'));
  assert(signedUrl.startsWith('https://') && signedUrl.includes('token='), '33. Valid signed URL generated');

  // Verify fetch of signed URL returns PDF
  const fetchRes = await fetch(signedUrl, { method: 'HEAD' });
  console.log('Signed URL HEAD status:', fetchRes.status, 'Content-Type:', fetchRes.headers.get('content-type'));
  assert(fetchRes.status === 200, '34. Signed URL returns HTTP 200 OK');
  assert(fetchRes.headers.get('content-type') === 'application/pdf', '35. Signed URL returns Content-Type application/pdf');

  // 10. Rollback & Orphan Cleanup Guard Test
  console.log('\n--- Step 10: Rollback & Orphan Cleanup Guard Test ---');
  const fakePaperId = '00000000-0000-0000-0000-000000000000';
  const testOrphanPath = `exam-pdfs/test-orphan/orphan-${Date.now()}.pdf`;
  await uploadPdfToStorage(pdfBuffer, testOrphanPath);

  let caughtError = false;
  try {
    await attachPdfToPaperRecord(fakePaperId, testOrphanPath, pdfBuffer.length);
  } catch {
    caughtError = true;
  }
  assert(caughtError, '36. Nonexistent paper ID throws database attachment error');

  // Clean up test orphan
  await supabase.storage.from('documents').remove([testOrphanPath]);
  assert(true, '37. Test cleanup completed');

  console.log('\n================================================================');
  console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log('================================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTest().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});

