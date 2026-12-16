import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';
import { ExamGuideRecord } from '@/lib/exam-guides/types';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(req: NextRequest, { params }: RouteContext) {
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
    const { data, error } = await supabase
      .from('exam_guides')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Guide not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, guide: data as ExamGuideRecord });
  } catch (err: any) {
    console.error('[Admin Exam Guide GET by ID] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: RouteContext) {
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

    const body = await req.json();
    const { title, subtitle, description, status, guide_data, version, exam_year } = body;

    const updatePayload: Record<string, any> = {
      updated_at: new Date().toISOString(),
    };

    if (title !== undefined) updatePayload.title = title;
    if (subtitle !== undefined) updatePayload.subtitle = subtitle;
    if (description !== undefined) updatePayload.description = description;
    if (status !== undefined) updatePayload.status = status;
    if (version !== undefined) updatePayload.version = version;
    if (exam_year !== undefined) updatePayload.exam_year = Number(exam_year);
    if (guide_data !== undefined) {
      updatePayload.guide_data = guide_data;
      if (title && guide_data.metadata) guide_data.metadata.title = title;
      if (subtitle && guide_data.metadata) guide_data.metadata.subtitle = subtitle;
      if (description && guide_data.metadata) guide_data.metadata.shortDescription = description;
      guide_data.lastUpdated = new Date().toISOString();
    }

    const supabase = await getAdminStorageClient();
    const { data: updatedRecord, error } = await supabase
      .from('exam_guides')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, guide: updatedRecord });
  } catch (err: any) {
    console.error('[Admin Exam Guide PUT] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: RouteContext) {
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

    // Check if it should be archived or deleted
    const { data: guide } = await supabase
      .from('exam_guides')
      .select('status, is_current_published')
      .eq('id', id)
      .maybeSingle();

    if (!guide) {
      return NextResponse.json({ error: 'Guide not found.' }, { status: 404 });
    }

    // Set to archived and unset is_current_published
    const { error: archiveErr } = await supabase
      .from('exam_guides')
      .update({
        status: 'archived',
        is_current_published: false,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (archiveErr) {
      return NextResponse.json({ error: archiveErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Guide archived successfully.' });
  } catch (err: any) {
    console.error('[Admin Exam Guide DELETE] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
