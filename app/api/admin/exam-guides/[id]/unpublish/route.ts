import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/admin/exam-guides/[id]/unpublish
 * Moves a published guide back to 'review' status and sets is_current_published = false.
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
    const { data: updatedGuide, error } = await supabase
      .from('exam_guides')
      .update({
        status: 'review',
        is_current_published: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Guide unpublished successfully.',
      guide: updatedGuide,
    });
  } catch (err: any) {
    console.error('[Admin Unpublish Guide POST] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
