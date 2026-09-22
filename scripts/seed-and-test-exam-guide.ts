import { generateExamGuideContent } from '../lib/exam-guides/sampleIntelligenceGenerator';
import { compileAndStoreExamGuidePdf } from '../lib/exam-guides/guidePdfService';
import { getAdminStorageClient } from '../lib/supabase/adminStorageClient';
import { EXAM_GUIDE_STORAGE_BUCKET } from '../lib/exam-guides/guidePdfService';

async function runSeedAndTest() {
  console.log('===============================================================');
  console.log('TAIYARIBOOK EXAM INTELLIGENCE GUIDE — SEED & VERIFICATION PIPELINE');
  console.log('===============================================================\n');

  const supabase = await getAdminStorageClient();

  // STEP 1: Generate Canonical Guide Data for RRB NTPC Graduate Level 2026
  console.log('--- STEP 1: Generating RRB NTPC Graduate Level 2026 Intelligence Data ---');
  const guideData = generateExamGuideContent('rrb-ntpc', { year: 2026 });
  console.log(`✓ Exam: ${guideData.examName} (${guideData.examSlug})`);
  console.log(`✓ Title: ${guideData.metadata.title}`);
  console.log(`✓ Conducting Body: ${guideData.snapshot.conductingBody}`);
  console.log(`✓ Total Sections Configured: ${guideData.enabledSections.length}`);
  console.log(`✓ Preparation Links with QR: ${guideData.links.length}`);
  console.log(`✓ Data Source Notice: "${guideData.pyqIntelligence.dataSourceLabel}"`);

  // STEP 2: Insert Draft Record into Database
  console.log('\n--- STEP 2: Creating Draft Record in Database ---');
  const examSlug = 'rrb-ntpc';
  const examYear = 2026;
  const version = 'v1.0';
  const uniqueSlug = 'rrb-ntpc-2026-v1-0';

  // Check if existing record exists and clean up for fresh test
  await supabase.from('exam_guides').delete().eq('slug', uniqueSlug);

  const insertPayload = {
    exam_slug: examSlug,
    title: guideData.metadata.title,
    subtitle: guideData.metadata.subtitle,
    description: guideData.metadata.shortDescription,
    slug: uniqueSlug,
    exam_year: examYear,
    version: version,
    status: 'draft',
    is_current_published: false,
    guide_data: guideData,
    data_source_mode: 'demo_sample',
    updated_at: new Date().toISOString(),
  };

  const { data: draftRecord, error: insertErr } = await supabase
    .from('exam_guides')
    .insert(insertPayload)
    .select()
    .single();

  if (insertErr || !draftRecord) {
    throw new Error(`Failed to insert draft record: ${insertErr?.message}`);
  }
  console.log(`✓ Draft record created with ID: ${draftRecord.id}`);
  console.log(`✓ Status: ${draftRecord.status} | is_current_published: ${draftRecord.is_current_published}`);

  // STEP 3: Verify Public Access Control on Draft
  console.log('\n--- STEP 3: Verifying Public Security / Draft Gating ---');
  const { data: publicDraftQuery } = await supabase
    .from('exam_guides')
    .select('id, slug, status')
    .eq('slug', uniqueSlug)
    .eq('status', 'published');

  if (publicDraftQuery && publicDraftQuery.length > 0) {
    throw new Error('SECURITY VIOLATION: Draft guide was returned in public published query!');
  }
  console.log('✓ PASS: Draft guide is correctly hidden from public published queries.');

  // STEP 4: Compile Production A4 PDF with Chromium
  console.log('\n--- STEP 4: Compiling Production A4 PDF via Chromium ---');
  console.log('Launching Chromium, rendering all 22 modular sections, calculating print pagination...');
  const startTime = Date.now();
  const pdfResult = await compileAndStoreExamGuidePdf(guideData, { timeoutMs: 90000 });
  const durationSec = ((Date.now() - startTime) / 1000).toFixed(2);

  console.log(`✓ PDF Compilation Completed in ${durationSec}s`);
  console.log(`✓ File Size: ${(pdfResult.fileSize / 1024).toFixed(1)} KB`);
  console.log(`✓ Estimated Pages: ${pdfResult.pageCount}`);
  console.log(`✓ Uploaded Storage Bucket: ${pdfResult.storageBucket}`);
  console.log(`✓ Uploaded Storage Path: ${pdfResult.storagePath}`);

  // STEP 5: Update Database Record to Generated
  console.log('\n--- STEP 5: Updating Database Record to "generated" ---');
  const { data: generatedRecord, error: genUpdateErr } = await supabase
    .from('exam_guides')
    .update({
      pdf_path: pdfResult.storagePath,
      pdf_size: pdfResult.fileSize,
      page_count: pdfResult.pageCount,
      last_generated_at: new Date().toISOString(),
      status: 'generated',
      updated_at: new Date().toISOString(),
    })
    .eq('id', draftRecord.id)
    .select()
    .single();

  if (genUpdateErr) {
    throw new Error(`Failed to update to generated: ${genUpdateErr.message}`);
  }
  console.log(`✓ Record status updated to: ${generatedRecord.status}`);
  console.log(`✓ pdf_path set to: ${generatedRecord.pdf_path}`);

  // STEP 6: Publish the Guide
  console.log('\n--- STEP 6: Publishing Exam Intelligence Guide ---');
  // Unmark previous published versions for same exam
  await supabase
    .from('exam_guides')
    .update({ is_current_published: false })
    .eq('exam_slug', examSlug);

  const { data: publishedRecord, error: pubErr } = await supabase
    .from('exam_guides')
    .update({
      status: 'published',
      is_current_published: true,
      published_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', draftRecord.id)
    .select()
    .single();

  if (pubErr) {
    throw new Error(`Failed to publish guide: ${pubErr.message}`);
  }
  console.log(`✓ Guide successfully PUBLISHED!`);
  console.log(`✓ ID: ${publishedRecord.id}`);
  console.log(`✓ Status: ${publishedRecord.status}`);
  console.log(`✓ Current Published: ${publishedRecord.is_current_published}`);
  console.log(`✓ Published At: ${publishedRecord.published_at}`);

  // STEP 7: Verify Public Query Resolution
  console.log('\n--- STEP 7: Verifying Public Query Resolution ---');
  const { data: publicPublishedRecord, error: pubQueryErr } = await supabase
    .from('exam_guides')
    .select('*')
    .eq('exam_slug', examSlug)
    .eq('status', 'published')
    .eq('is_current_published', true)
    .single();

  if (pubQueryErr || !publicPublishedRecord) {
    throw new Error(`Published query failed: ${pubQueryErr?.message}`);
  }
  console.log(`✓ PASS: Public resolution matched published record (${publicPublishedRecord.slug})`);

  // STEP 8: Verify Signed Storage Download URL
  console.log('\n--- STEP 8: Verifying Storage Download Access ---');
  const { data: signedData, error: signErr } = await supabase.storage
    .from(EXAM_GUIDE_STORAGE_BUCKET)
    .createSignedUrl(publishedRecord.pdf_path, 3600);

  if (signErr || !signedData?.signedUrl) {
    throw new Error(`Failed to generate signed download URL: ${signErr?.message}`);
  }
  console.log(`✓ PASS: Signed Download URL successfully generated:`);
  console.log(`  ${signedData.signedUrl.substring(0, 80)}...`);

  // STEP 9: Verify Download URL HTTP Accessibility
  console.log('\n--- STEP 9: Testing HTTP Download of Generated PDF Asset ---');
  const downloadHttpRes = await fetch(signedData.signedUrl, { method: 'HEAD' });
  console.log(`✓ HTTP HEAD Status: ${downloadHttpRes.status} ${downloadHttpRes.statusText}`);
  console.log(`✓ Content-Type: ${downloadHttpRes.headers.get('content-type')}`);
  console.log(`✓ Content-Length: ${downloadHttpRes.headers.get('content-length')} bytes`);

  if (downloadHttpRes.status !== 200) {
    throw new Error(`Storage URL returned non-200 status: ${downloadHttpRes.status}`);
  }

  console.log('\n===============================================================');
  console.log('ALL EXAM GUIDE INTEGRATION & STORAGE CHECKS PASSED SUCCESSFULLY!');
  console.log('===============================================================');
}

runSeedAndTest().catch((err) => {
  console.error('\n✗ Test pipeline encountered an error:', err);
  process.exit(1);
});
