import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';
import { ExamGuideRecord } from '@/lib/exam-guides/types';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * POST /api/admin/exam-guides/[id]/duplicate
 * Clones an existing guide into a new draft with incremented version.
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
    const { data: original, error: fetchErr } = await supabase
      .from('exam_guides')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (fetchErr || !original) {
      return NextResponse.json({ error: 'Original guide record not found.' }, { status: 404 });
    }

    const orig = original as ExamGuideRecord;

    // Determine new version string: e.g. v1.0 -> v1.1
    let nextVersion = 'v1.1';
    const match = orig.version.match(/^v?(\d+)\.(\d+)$/);
    if (match) {
      const major = parseInt(match[1], 10);
      const minor = parseInt(match[2], 10) + 1;
      nextVersion = `v${major}.${minor}`;
    } else {
      nextVersion = `${orig.version}-copy`;
    }

    const uniqueSlug = `${orig.exam_slug}-${orig.exam_year}-${nextVersion.replace(/[^a-z0-9]/gi, '-').toLowerCase()}-${Date.now().toString().slice(-4)}`;

    const clonedGuideData = JSON.parse(JSON.stringify(orig.guide_data));
    clonedGuideData.version = nextVersion;
    if (clonedGuideData.metadata) {
      clonedGuideData.metadata.version = nextVersion;
      clonedGuideData.metadata.lastUpdated = new Date().toISOString();
    }

    const insertPayload = {
      exam_id: orig.exam_id,
      exam_slug: orig.exam_slug,
      title: `${orig.title} (${nextVersion})`,
      subtitle: orig.subtitle,
      description: orig.description,
      slug: uniqueSlug,
      exam_year: orig.exam_year,
      version: nextVersion,
      status: 'draft',
      is_current_published: false,
      guide_data: clonedGuideData,
      pdf_path: null,
      pdf_size: null,
      page_count: null,
      download_count: 0,
      data_source_mode: orig.data_source_mode,
      created_by:
        typeof authResult.userId === 'string' &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(authResult.userId)
          ? authResult.userId
          : null,
      updated_at: new Date().toISOString(),
    };

    const { data: newRecord, error: insertErr } = await supabase
      .from('exam_guides')
      .insert(insertPayload)
      .select()
      .single();

    if (insertErr) {
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Guide duplicated successfully as draft.',
      guide: newRecord,
    });
  } catch (err: any) {
    console.error('[Admin Duplicate Guide POST] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
