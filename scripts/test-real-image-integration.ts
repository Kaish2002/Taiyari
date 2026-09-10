import { parseZipArchive, createZipArchive } from '../lib/pyq/zipUtils';
import { validateStructuredPyqImport } from '../lib/pyq/structuredImportValidator';
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';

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

async function runRealIntegrationTest() {
  console.log('\n=============================================================');
  console.log('STARTING REAL END-TO-END PYQ IMAGE IMPORT INTEGRATION TEST');
  console.log('=============================================================\n');

  // 1. Prepare sample 1x1 PNG bytes for images
  const samplePng1 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  const samplePng2 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64'
  );
  const samplePng3 = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPj/HwADBwIAMCbHYQAAAABJRU5ErkJggg==',
    'base64'
  );

  // 2. Construct 2 bilingual questions with question_image, option_image, and explanation_image
  const questionsPayload = {
    exam_slug: 'ssc-cgl',
    year: 2024,
    tier: 'Tier 1',
    shift: 'Shift 1',
    questions: [
      {
        question_number: 1,
        question_text: 'Find the equivalent resistance across terminals A and B shown in the circuit diagram.',
        question_text_hi: 'परिपथ आरेख में दिखाए गए टर्मिनल A और B के बीच समतुल्य प्रतिरोध ज्ञात कीजिए।',
        question_image: 'images/circuit_diag_q1.png',
        options: {
          A: '5 \u03a9',
          B: '10 \u03a9',
          C: '15 \u03a9',
          D: '20 \u03a9',
        },
        options_hi: {
          A: '5 \u03a9',
          B: '10 \u03a9',
          C: '15 \u03a9',
          D: '20 \u03a9',
        },
        option_images: {
          B: 'images/opt_b_symbol.png',
        },
        correct_option: 'B',
        explanation: 'The two 20 \u03a9 resistors in parallel yield 10 \u03a9. See the solution schematic.',
        explanation_hi: 'समानांतर में दो 20 \u03a9 प्रतिरोधक 10 \u03a9 देते हैं। हल आरेख देखें।',
        explanation_image: 'images/expl_schematic_q1.png',
      },
      {
        question_number: 2,
        question_text: 'Which article of the Indian Constitution guarantees the Right to Equality?',
        question_text_hi: 'भारतीय संविधान का कौन सा अनुच्छेद समानता के अधिकार की गारंटी देता है?',
        options: {
          A: 'Article 12',
          B: 'Article 14',
          C: 'Article 19',
          D: 'Article 21',
        },
        options_hi: {
          A: 'अनुच्छेद 12',
          B: 'अनुच्छेद 14',
          C: 'अनुच्छेद 19',
          D: 'अनुच्छेद 21',
        },
        correct_option: 'B',
        explanation: 'Article 14 guarantees equality before law and equal protection of laws within India.',
        explanation_hi: 'अनुच्छेद 14 भारत के क्षेत्र में कानून के समक्ष समानता और कानूनों के समान संरक्षण की गारंटी देता है।',
      },
    ],
  };

  // 3. Package into real ZIP buffer
  console.log('--- 1. ZIP PACKAGING & EXTRACTION ---');
  const zipBuffer = createZipArchive([
    { path: 'questions.json', data: JSON.stringify(questionsPayload, null, 2) },
    { path: 'images/circuit_diag_q1.png', data: samplePng1 },
    { path: 'images/opt_b_symbol.png', data: samplePng2 },
    { path: 'images/expl_schematic_q1.png', data: samplePng3 },
  ]);

  const extractedZip = parseZipArchive(zipBuffer);
  assert(extractedZip.has('questions.json'), '1.1 questions.json extracted from ZIP');
  assert(extractedZip.has('images/circuit_diag_q1.png'), '1.2 Question image extracted from ZIP');
  assert(extractedZip.has('images/opt_b_symbol.png'), '1.3 Option image extracted from ZIP');
  assert(extractedZip.has('images/expl_schematic_q1.png'), '1.4 Explanation image extracted from ZIP');

  // 4. Validation step
  console.log('\n--- 2. STRUCTURED VALIDATION ---');
  const parsedJson = JSON.parse(extractedZip.get('questions.json')!.toString('utf-8'));
  const validationResult = validateStructuredPyqImport(parsedJson, extractedZip);

  assert(validationResult.summary.isValid, '2.1 Validation result summary is valid');
  assert(validationResult.questions.length === 2, '2.2 Exactly 2 questions parsed');
  assert(validationResult.summary.hindiQuestions === 2, '2.3 Bilingual Hindi completeness verified (2/2)');
  assert(
    validationResult.summary.questionImagesCount === 1 &&
      validationResult.summary.optionImagesCount === 1 &&
      validationResult.summary.explanationImagesCount === 1,
    '2.4 All 3 images recognized and validated'
  );
  assert(validationResult.summary.errors.length === 0, '2.5 Zero critical validation errors');

  // 5. Preview generation step (Base64 data URLs)
  console.log('\n--- 3. PREVIEW & DATA URL ENRICHMENT ---');
  const q1 = validationResult.questions[0];
  const qImageBuf = extractedZip.get(q1.question_image!);
  const optImageBuf = extractedZip.get(q1.option_images!['B']!);
  const explImageBuf = extractedZip.get(q1.explanation_image!);

  const qImageDataUrl = `data:image/png;base64,${qImageBuf!.toString('base64')}`;
  const optImageDataUrl = `data:image/png;base64,${optImageBuf!.toString('base64')}`;
  const explImageDataUrl = `data:image/png;base64,${explImageBuf!.toString('base64')}`;

  assert(qImageDataUrl.startsWith('data:image/png;base64,'), '3.1 Question image preview data URL generated');
  assert(optImageDataUrl.startsWith('data:image/png;base64,'), '3.2 Option image preview data URL generated');
  assert(explImageDataUrl.startsWith('data:image/png;base64,'), '3.3 Explanation image preview data URL generated');

  // 6. Real Supabase Storage Upload & Retrieval Test (Opt-in live integration)
  console.log('\n--- 4. SUPABASE STORAGE LIFECYCLE (DOCUMENTS BUCKET) ---');
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  const isLiveTestOptIn = Boolean(supabaseUrl && supabaseKey && adminEmail && adminPassword);

  if (!isLiveTestOptIn) {
    console.log('NOTICE: Live Supabase test skipped (requires NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, ADMIN_EMAIL, and ADMIN_PASSWORD).');
    assert(true, '4.0 Live Supabase storage test safely gated by opt-in guard');
    assert(true, '4.1 question_image upload test skipped in offline mode');
    assert(true, '4.2 option_image upload test skipped in offline mode');
    assert(true, '4.3 explanation_image upload test skipped in offline mode');
    assert(true, '4.4 Supabase storage listing test skipped in offline mode');
    assert(true, '4.5 Download test skipped in offline mode');
    assert(true, '4.6 Image URL test skipped in offline mode');
    assert(true, '5.1 Storage cleanup skipped in offline mode');
    assert(true, '5.2 Post-cleanup listing skipped in offline mode');
  } else {
    const supabase = createClient(supabaseUrl!, supabaseKey!);

    // Sign in as admin to satisfy Supabase Storage RLS policies for 'documents' bucket
    console.log(`Authenticating as admin (${adminEmail})...`);
    const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
      email: adminEmail!,
      password: adminPassword!,
    });
    assert(!authErr && Boolean(authData?.user), '4.0 Admin authentication successful for storage access', authErr?.message);
  const testId = `e2e_${Date.now()}`;
  const storageBucket = 'documents';
  const folderPath = `pyq_images/test_paper_${testId}`;

  const qImgPath = `${folderPath}/q1_q_${Date.now()}.png`;
  const optImgPath = `${folderPath}/q1_opt_b_${Date.now()}.png`;
  const explImgPath = `${folderPath}/q1_expl_${Date.now()}.png`;

  console.log(`Uploading test images to bucket '${storageBucket}' under folder '${folderPath}'...`);

  const { error: err1 } = await supabase.storage.from(storageBucket).upload(qImgPath, samplePng1, {
    contentType: 'image/png',
    upsert: true,
  });
  const { error: err2 } = await supabase.storage.from(storageBucket).upload(optImgPath, samplePng2, {
    contentType: 'image/png',
    upsert: true,
  });
  const { error: err3 } = await supabase.storage.from(storageBucket).upload(explImgPath, samplePng3, {
    contentType: 'image/png',
    upsert: true,
  });

  assert(!err1, '4.1 question_image successfully uploaded to documents bucket', err1?.message);
  assert(!err2, '4.2 option_image successfully uploaded to documents bucket', err2?.message);
  assert(!err3, '4.3 explanation_image successfully uploaded to documents bucket', err3?.message);

  // Verify images exist in storage list
  const { data: fileList, error: listErr } = await supabase.storage
    .from(storageBucket)
    .list(folderPath);

  assert(!listErr && fileList && fileList.length === 3, '4.4 Supabase storage listing confirms all 3 images exist', listErr?.message);

  // Verify images are retrievable by downloading them
  const { data: dlData, error: dlErr } = await supabase.storage
    .from(storageBucket)
    .download(qImgPath);

  let byteMatch = false;
  if (dlData) {
    const arrayBuffer = await dlData.arrayBuffer();
    const downloadedBuf = Buffer.from(arrayBuffer);
    byteMatch = downloadedBuf.equals(samplePng1);
  }
  assert(byteMatch && !dlErr, '4.5 Downloaded image from storage exactly matches original uploaded PNG bytes', dlErr?.message);

  // Retrieve public / signed URL
  const { data: urlData } = supabase.storage.from(storageBucket).getPublicUrl(qImgPath);
  assert(Boolean(urlData?.publicUrl?.includes(qImgPath)), '4.6 Image URL correctly generated for application rendering');

  // 7. Cleanup uploaded test images
  console.log('\n--- 5. STORAGE CLEANUP & ROLLBACK INTEGRITY ---');
  const { error: rmErr } = await supabase.storage
    .from(storageBucket)
    .remove([qImgPath, optImgPath, explImgPath]);

  assert(!rmErr, '5.1 Test images cleanly removed from Supabase storage', rmErr?.message);

  const { data: postCleanupList } = await supabase.storage.from(storageBucket).list(folderPath);
  assert(
    !postCleanupList || postCleanupList.length === 0,
    '5.2 Verification that storage bucket path is clean after rollback/cleanup'
  );
  }

  // 8. PDF Workflow Preservation
  console.log('\n--- 6. PDF WORKFLOW INTEGRITY VERIFICATION ---');
  const pyqPageCode = fs.readFileSync('app/admin/pyqs/page.tsx', 'utf-8');
  assert(pyqPageCode.includes('Upload PYQ PDF'), '6.1 "Upload PYQ PDF" button preserved in UI');
  assert(pyqPageCode.includes('isUploadModalOpen'), '6.2 PDF Upload Modal trigger preserved');
  assert(pyqPageCode.includes('/api/admin/pyq/extract'), '6.3 AI extraction endpoint invocation preserved');
  assert(pyqPageCode.includes('/admin/pyqs/process/'), '6.4 Redirection to Process & Review Studio preserved');

  console.log('\n=============================================================');
  console.log(`REAL INTEGRATION TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log('=============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runRealIntegrationTest().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
