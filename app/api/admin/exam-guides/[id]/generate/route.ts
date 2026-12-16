import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';
import { compileAndStoreExamGuidePdf } from '@/lib/exam-guides/guidePdfService';
import { ExamGuideRecord, GuideStatus } from '@/lib/exam-guides/types';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 120; // Allow enough time for Puppeteer generation

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/admin/exam-guides/[id]/generate
 * Compiles production A4 PDF from guide data, uploads to Supabase storage,
 * and updates record status to 'generated'.
 */
export async function POST(req: NextRequest, { params }: RouteContext) {
  try {
    const authResult = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authResult.authorized) {
      return NextResponse.json(
        { error: authResult.error || 'UNAUTHORIZED' },
        { status: authResult.error === 'MFA_REQUIRED_AAL2' ? 403 : 401 }
      );
    }

    const resolvedParams = await params;
    const { id } = resolvedParams;

    const supabase = await getAdminStorageClient();
    const { data: guideRecord, error: fetchErr } = await supabase
      .from('exam_guides')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !guideRecord) {
      return NextResponse.json({ error: 'Guide record not found.' }, { status: 404 });
    }

    const typedRecord = guideRecord as ExamGuideRecord;
    const guideData = typedRecord.guide_data;

    // Compile PDF and upload to Storage
    const result = await compileAndStoreExamGuidePdf(guideData);

    const newStatus: GuideStatus = typedRecord.status === 'published' ? 'published' : 'generated';

    const { data: updatedRecord, error: updateErr } = await supabase
      .from('exam_guides')
      .update({
        pdf_path: result.storagePath,
        pdf_size: result.fileSize,
        page_count: result.pageCount,
        last_generated_at: new Date().toISOString(),
        status: newStatus,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'PDF generated and uploaded successfully.',
      guide: updatedRecord,
      meta: {
        fileSize: result.fileSize,
        pageCount: result.pageCount,
        storagePath: result.storagePath,
      },
    });
  } catch (err: any) {
    console.error('[Admin Generate PDF POST] Error:', err);
    return NextResponse.json({ error: err.message || 'PDF Generation Failed' }, { status: 500 });
  }
}
