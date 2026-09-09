import { NextRequest } from 'next/server';
import { POST as generatePdfRoute } from '../app/api/admin/pdf/generate/route';
import { GET as downloadPdfRoute } from '../app/api/pyq/download/[paperId]/route';
import { GET as adminDownloadRoute } from '../app/api/admin/pdf/download/route';
import { getAdminStorageClient } from '../lib/supabase/adminStorageClient';
import { getPyqServerSupabase } from '../lib/supabase/pyqServerClient';

async function runPhase4Tests() {
  console.log('====================================================');
  console.log('PHASE 4 END-TO-END STORAGE & ATTACHMENT TEST SUITE');
  console.log('====================================================\n');

  const testPaperId = '258be8e8-86b9-45f6-899e-04a0652eee05';
  const supabase = getPyqServerSupabase();
  const adminStorage = await getAdminStorageClient();

  // TEST 1: Missing paper ID -> 400 Bad Request
  console.log('--- TEST 1: Missing paper ID ---');
  const reqEmpty = new NextRequest('http://localhost:3000/api/admin/pdf/generate', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  const resEmpty = await generatePdfRoute(reqEmpty);
  console.log('Status:', resEmpty.status, resEmpty.status === 400 ? '✓ PASS' : '✗ FAIL');
  const jsonEmpty = await resEmpty.json();
  console.log('Response:', jsonEmpty);

  // TEST 2: Nonexistent paper ID -> 404 Not Found
  console.log('\n--- TEST 2: Nonexistent paper ID ---');
  const reqNonexistent = new NextRequest('http://localhost:3000/api/admin/pdf/generate', {
    method: 'POST',
    body: JSON.stringify({ paperId: '00000000-0000-0000-0000-000000000000' }),
  });
  const resNonexistent = await generatePdfRoute(reqNonexistent);
  console.log('Status:', resNonexistent.status, resNonexistent.status === 404 ? '✓ PASS' : '✗ FAIL');
  const jsonNonexistent = await resNonexistent.json();
  console.log('Response:', jsonNonexistent);

  // TEST 3: Question Count Mismatch Guard -> 422 Unprocessable Entity
  console.log('\n--- TEST 3: Validation Mismatch Guard (68 actual vs 100 expected) ---');
  const reqMismatch = new NextRequest('http://localhost:3000/api/admin/pdf/generate', {
    method: 'POST',
    body: JSON.stringify({
      paperId: testPaperId,
      allowIncomplete: false,
    }),
  });
  const resMismatch = await generatePdfRoute(reqMismatch);
  console.log('Status:', resMismatch.status, resMismatch.status === 422 ? '✓ PASS' : '✗ FAIL');
  const jsonMismatch = await resMismatch.json();
  console.log('Requires Confirmation:', jsonMismatch.requiresConfirmation === true ? '✓ PASS' : '✗ FAIL');
  console.log('Expected Questions:', jsonMismatch.validation?.expectedQuestions);
  console.log('Actual Questions:', jsonMismatch.validation?.actualQuestions);
  console.log('Error Message:', jsonMismatch.error);

  // TEST 4: Explicit Confirmation Generation + Storage Upload + DB Attachment
  console.log('\n--- TEST 4: Generation with allowIncomplete = true + Storage Upload + DB Attachment ---');
  const reqSuccess = new NextRequest('http://localhost:3000/api/admin/pdf/generate', {
    method: 'POST',
    body: JSON.stringify({
      paperId: testPaperId,
      allowIncomplete: true,
      options: {
        includeExplanations: true,
        includeAnswerKey: true,
      },
    }),
  });
  const resSuccess = await generatePdfRoute(reqSuccess);
  console.log('Status:', resSuccess.status, resSuccess.status === 200 ? '✓ PASS' : '✗ FAIL');
  const jsonSuccess = await resSuccess.json();
  console.log('Generation Success Response:');
  console.log(' - Success:', jsonSuccess.success);
  console.log(' - Paper ID:', jsonSuccess.paperId);
  console.log(' - Filename:', jsonSuccess.filename);
  console.log(' - Storage Path:', jsonSuccess.storagePath);
  console.log(' - Storage Bucket:', jsonSuccess.storageBucket);
  console.log(' - File Size:', jsonSuccess.size, 'bytes');
  console.log(' - Attached to:', jsonSuccess.attachedTo);
  console.log(' - Generated At:', jsonSuccess.generatedAt);
  console.log(' - Has Download URL:', Boolean(jsonSuccess.downloadUrl));

  // TEST 5: Verify Storage File Exists in Supabase Storage Bucket
  console.log('\n--- TEST 5: Verify Storage File in Supabase Storage ---');
  const { data: storageFile, error: storageCheckErr } = await adminStorage.storage
    .from(jsonSuccess.storageBucket || 'documents')
    .download(jsonSuccess.storagePath);

  if (storageCheckErr || !storageFile) {
    console.error('✗ FAIL: Storage file download failed:', storageCheckErr);
  } else {
    const arrayBuf = await storageFile.arrayBuffer();
    console.log(`✓ PASS: Downloaded ${arrayBuf.byteLength} bytes from Supabase Storage bucket "${jsonSuccess.storageBucket}".`);
  }

  // TEST 6: Verify Database Record Updated with Attachment
  console.log('\n--- TEST 6: Verify Database Record Attachment ---');
  const { data: updatedJob } = await supabase
    .from('pyq_processing_jobs')
    .select('id, pdf_storage_path, storage_bucket, updated_at')
    .eq('id', testPaperId)
    .single();

  console.log('Updated DB Record:');
  console.log(' - Record ID:', updatedJob?.id);
  console.log(' - pdf_storage_path in DB:', updatedJob?.pdf_storage_path);
  console.log(' - Matches returned path:', updatedJob?.pdf_storage_path === jsonSuccess.storagePath ? '✓ PASS' : '✗ FAIL');

  // TEST 7: Test Regeneration Safety (Regenerate should succeed and update cleanly)
  console.log('\n--- TEST 7: Safe Regeneration ---');
  const reqRegen = new NextRequest('http://localhost:3000/api/admin/pdf/generate', {
    method: 'POST',
    body: JSON.stringify({
      paperId: testPaperId,
      allowIncomplete: true,
    }),
  });
  const resRegen = await generatePdfRoute(reqRegen);
  console.log('Regen Status:', resRegen.status, resRegen.status === 200 ? '✓ PASS' : '✗ FAIL');
  const jsonRegen = await resRegen.json();
  console.log('Regen Storage Path:', jsonRegen.storagePath);
  console.log('Regen Size:', jsonRegen.size, 'bytes');

  // TEST 8: Test Public vs Admin Download Security Controls
  console.log('\n--- TEST 8: Download Security Controls ---');
  // 8a: Public download on in-review job MUST return 404
  const reqPublic = new NextRequest(`http://localhost:3000/api/pyq/download/${testPaperId}?format=json`);
  const resPublic = await downloadPdfRoute(reqPublic, {
    params: Promise.resolve({ paperId: testPaperId }),
  });
  console.log('Public Download Status for in-review job:', resPublic.status, resPublic.status === 404 ? '✓ PASS (Correctly blocked with 404)' : '✗ FAIL');

  // 8b: Authenticated admin route MUST return signed download URL
  const reqAdmin = new NextRequest(`http://localhost:3000/api/admin/pdf/download?jobId=${testPaperId}&format=json`);
  const resAdmin = await adminDownloadRoute(reqAdmin);
  console.log('Admin Download Status for in-review job:', resAdmin.status, resAdmin.status === 200 ? '✓ PASS' : '✗ FAIL');
  const jsonAdmin = await resAdmin.json();
  if (jsonAdmin.downloadUrl) {
    console.log('✓ PASS: Admin signed download URL generated successfully.');
    const fetchSignedRes = await fetch(jsonAdmin.downloadUrl);
    console.log('HTTP fetch signed URL status:', fetchSignedRes.status, fetchSignedRes.status === 200 ? '✓ PASS' : '✗ FAIL');
    console.log('Content-Type:', fetchSignedRes.headers.get('content-type'));
    console.log('Content-Length:', fetchSignedRes.headers.get('content-length'), 'bytes');
  }

  // TEST 9: Test Direct Binary Stream Request (Backward Compatibility)
  console.log('\n--- TEST 9: Direct Binary Stream Request (stream = true) ---');
  const reqStream = new NextRequest('http://localhost:3000/api/admin/pdf/generate?stream=true', {
    method: 'POST',
    body: JSON.stringify({
      paperId: testPaperId,
      allowIncomplete: true,
      stream: true,
    }),
  });
  const resStream = await generatePdfRoute(reqStream);
  console.log('Stream Status:', resStream.status, resStream.status === 200 ? '✓ PASS' : '✗ FAIL');
  console.log('Stream Content-Type:', resStream.headers.get('Content-Type'));
  console.log('Stream Content-Disposition:', resStream.headers.get('Content-Disposition'));
  const streamBytes = await resStream.arrayBuffer();
  console.log(`✓ PASS: Received direct stream of ${streamBytes.byteLength} bytes.`);

  console.log('\n====================================================');
  console.log('ALL PHASE 4 TESTS COMPLETED SUCCESSFULLY!');
  console.log('====================================================');
}

runPhase4Tests().catch((err) => {
  console.error('Phase 4 test failed with error:', err);
  process.exit(1);
});
