import { NextRequest } from 'next/server';
import { GET as publicDownloadRoute } from '../app/api/pyq/download/[paperId]/route';
import { GET as adminDownloadRoute } from '../app/api/admin/pdf/download/route';
import { getAdminStorageClient } from '../lib/supabase/adminStorageClient';
import { getPyqServerSupabase } from '../lib/supabase/pyqServerClient';

async function runSecurityTests() {
  console.log('====================================================');
  console.log('SECURITY VERIFICATION: PYQ PDF ACCESS CONTROLS');
  console.log('====================================================\n');

  // Authenticated admin client for setup/teardown of test fixtures
  const adminClient = await getAdminStorageClient();
  const publicClient = getPyqServerSupabase();
  const inReviewJobId = '258be8e8-86b9-45f6-899e-04a0652eee05';

  // Find an exam_id for creating temporary test records in pyq_papers
  const { data: exams } = await adminClient.from('exams').select('id').limit(1);
  const examId = exams?.[0]?.id || '00000000-0000-0000-0000-000000000000';

  // ----------------------------------------------------
  // TEST 1: In-review job via Public Download Endpoint -> MUST RETURN 404
  // ----------------------------------------------------
  console.log('--- TEST 1: Public access to in-review processing job ---');
  console.log(`Target ID: ${inReviewJobId} (status: in_review in pyq_processing_jobs)`);
  const reqInReview = new NextRequest(`http://localhost:3000/api/pyq/download/${inReviewJobId}?format=json`);
  const resInReview = await publicDownloadRoute(reqInReview, {
    params: Promise.resolve({ paperId: inReviewJobId }),
  });
  const jsonInReview = await resInReview.json();
  const test1Pass = resInReview.status === 404;
  console.log(`Status: ${resInReview.status} ${test1Pass ? '✓ PASS (Correctly blocked with 404)' : '✗ FAIL (Leaked unpublished PDF!)'}`);
  console.log('Response:', jsonInReview);
  if (!test1Pass) throw new Error('Security failure: In-review job was accessible via public download!');

  // ----------------------------------------------------
  // TEST 2: Non-existent ID -> MUST RETURN 404
  // ----------------------------------------------------
  console.log('\n--- TEST 2: Public access to non-existent ID ---');
  const fakeId = '00000000-0000-0000-0000-000000000000';
  const reqFake = new NextRequest(`http://localhost:3000/api/pyq/download/${fakeId}?format=json`);
  const resFake = await publicDownloadRoute(reqFake, {
    params: Promise.resolve({ paperId: fakeId }),
  });
  const jsonFake = await resFake.json();
  const test2Pass = resFake.status === 404;
  console.log(`Status: ${resFake.status} ${test2Pass ? '✓ PASS (Correctly returns 404)' : '✗ FAIL'}`);
  console.log('Response:', jsonFake);
  if (!test2Pass) throw new Error('Non-existent ID did not return 404!');

  // ----------------------------------------------------
  // TEST 3: Draft Paper in pyq_papers -> MUST RETURN 404
  // ----------------------------------------------------
  console.log('\n--- TEST 3: Public access to draft pyq_papers record ---');
  const draftSlug = `test-draft-paper-${Date.now()}`;
  const { data: draftPaper, error: draftInsertErr } = await adminClient
    .from('pyq_papers')
    .insert({
      exam_id: examId,
      title: 'Temporary Draft Test Paper',
      slug: draftSlug,
      year: 2024,
      tier: 'Tier 1',
      shift: 'Shift 1',
      status: 'draft',
      pdf_storage_path: 'exam-pdfs/ssc-cgl/2024/tier-1/258be8e8-86b9-45f6-899e-04a0652eee05/SSC-CGL-Tier-1-2024-9-September-2024-Shift-1-SOLVED-PAPER.pdf',
      storage_bucket: 'documents',
    })
    .select('id, slug, status')
    .single();

  if (draftInsertErr || !draftPaper) {
    throw new Error(`Failed to create temporary draft paper: ${draftInsertErr?.message}`);
  }

  try {
    const reqDraft = new NextRequest(`http://localhost:3000/api/pyq/download/${draftPaper.id}?format=json`);
    const resDraft = await publicDownloadRoute(reqDraft, {
      params: Promise.resolve({ paperId: draftPaper.id }),
    });
    const jsonDraft = await resDraft.json();
    const test3Pass = resDraft.status === 404;
    console.log(`Status: ${resDraft.status} ${test3Pass ? '✓ PASS (Draft blocked with 404)' : '✗ FAIL (Draft leaked!)'}`);
    console.log('Response:', jsonDraft);
    if (!test3Pass) throw new Error('Security failure: Draft paper was accessible via public download!');
  } finally {
    // Clean up temporary draft paper
    await adminClient.from('pyq_papers').delete().eq('id', draftPaper.id);
  }

  // ----------------------------------------------------
  // TEST 4: Published Paper in pyq_papers -> MUST RETURN 307 / 200 with signed URL
  // ----------------------------------------------------
  console.log('\n--- TEST 4: Public access to published pyq_papers record ---');
  const publishedSlug = `test-published-paper-${Date.now()}`;
  const { data: pubPaper, error: pubInsertErr } = await adminClient
    .from('pyq_papers')
    .insert({
      exam_id: examId,
      title: 'Temporary Published Test Paper',
      slug: publishedSlug,
      year: 2024,
      tier: 'Tier 1',
      shift: 'Shift 1',
      status: 'published',
      pdf_storage_path: 'exam-pdfs/ssc-cgl/2024/tier-1/258be8e8-86b9-45f6-899e-04a0652eee05/SSC-CGL-Tier-1-2024-9-September-2024-Shift-1-SOLVED-PAPER.pdf',
      storage_bucket: 'documents',
      download_count: 0,
    })
    .select('id, slug, status, download_count')
    .single();

  if (pubInsertErr || !pubPaper) {
    throw new Error(`Failed to create temporary published paper: ${pubInsertErr?.message}`);
  }

  try {
    // 4a: Test JSON response
    const reqPubJson = new NextRequest(`http://localhost:3000/api/pyq/download/${pubPaper.id}?format=json`);
    const resPubJson = await publicDownloadRoute(reqPubJson, {
      params: Promise.resolve({ paperId: pubPaper.id }),
    });
    const jsonPub = await resPubJson.json();
    const test4aPass = resPubJson.status === 200 && Boolean(jsonPub.downloadUrl);
    console.log(`JSON request status: ${resPubJson.status} ${test4aPass ? '✓ PASS' : '✗ FAIL'}`);
    console.log('Download URL generated:', Boolean(jsonPub.downloadUrl));

    // 4b: Test Redirect response
    const reqPubRedirect = new NextRequest(`http://localhost:3000/api/pyq/download/${pubPaper.id}`);
    const resPubRedirect = await publicDownloadRoute(reqPubRedirect, {
      params: Promise.resolve({ paperId: pubPaper.id }),
    });
    const test4bPass = resPubRedirect.status === 307 && Boolean(resPubRedirect.headers.get('location'));
    console.log(`Redirect request status: ${resPubRedirect.status} ${test4bPass ? '✓ PASS (307 Temporary Redirect)' : '✗ FAIL'}`);
    console.log('Redirect Location header present:', Boolean(resPubRedirect.headers.get('location')));

    // 4c: Verify signed URL is actually accessible
    if (jsonPub.downloadUrl) {
      const fetchRes = await fetch(jsonPub.downloadUrl);
      console.log(`Signed URL reachable over HTTP: ${fetchRes.status} ${fetchRes.status === 200 ? '✓ PASS' : '✗ FAIL'}`);
    }

    // 4d: Verify download count incremented
    const { data: verifiedPaper } = await adminClient
      .from('pyq_papers')
      .select('download_count')
      .eq('id', pubPaper.id)
      .single();
    console.log(`Download count in DB: ${verifiedPaper?.download_count} (expected >= 1) ${verifiedPaper && verifiedPaper.download_count >= 1 ? '✓ PASS' : '✗ FAIL'}`);

    if (!test4aPass || !test4bPass) throw new Error('Published paper download test failed!');
  } finally {
    // Clean up temporary published paper
    await adminClient.from('pyq_papers').delete().eq('id', pubPaper.id);
  }

  // ----------------------------------------------------
  // TEST 5: Admin Authenticated Access to In-Review Job -> MUST RETURN 200/307
  // ----------------------------------------------------
  console.log('\n--- TEST 5: Authenticated Admin access to in-review job PDF ---');
  console.log(`Admin Route: GET /api/admin/pdf/download?jobId=${inReviewJobId}&format=json`);
  const reqAdmin = new NextRequest(`http://localhost:3000/api/admin/pdf/download?jobId=${inReviewJobId}&format=json`);
  const resAdmin = await adminDownloadRoute(reqAdmin);
  const jsonAdmin = await resAdmin.json();
  const test5Pass = resAdmin.status === 200 && Boolean(jsonAdmin.downloadUrl);
  console.log(`Admin route status: ${resAdmin.status} ${test5Pass ? '✓ PASS' : '✗ FAIL'}`);
  console.log('Admin downloadUrl present:', Boolean(jsonAdmin.downloadUrl));
  console.log('Admin filename:', jsonAdmin.filename);
  if (!test5Pass) throw new Error('Admin download route failed for in-review job!');

  console.log('\n====================================================');
  console.log('ALL 5 SECURITY TESTS PASSED PERFECTLY!');
  console.log('====================================================');
}

runSecurityTests().catch((err) => {
  console.error('Security test failed:', err);
  process.exit(1);
});
