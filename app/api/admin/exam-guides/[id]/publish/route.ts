import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/admin/exam-guides/[id]/publish
 * Explicitly publishes an exam guide, makes it the current published version for that exam,
 * and sets any prior versions to is_current_published = false without deleting them.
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
    const { data: guide, error: fetchErr } = await supabase
      .from('exam_guides')
      .select('id, exam_slug, pdf_path, status')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !guide) {
      return NextResponse.json({ error: 'Guide record not found.' }, { status: 404 });
    }

    // 1. Unmark older published versions of the same exam
    await supabase
      .from('exam_guides')
      .update({ is_current_published: false })
      .eq('exam_slug', guide.exam_slug);

    // 2. Set this version to published & current
    const { data: publishedGuide, error: publishErr } = await supabase
      .from('exam_guides')
      .update({
        status: 'published',
        is_current_published: true,
        published_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (publishErr) {
      return NextResponse.json({ error: publishErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Guide published successfully.',
      guide: publishedGuide,
    });
  } catch (err: any) {
    console.error('[Admin Publish Guide POST] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
