import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';
import { generateExamGuideContent } from '@/lib/exam-guides/sampleIntelligenceGenerator';
import { ExamGuideRecord, GuideStatus } from '@/lib/exam-guides/types';
import {
  buildGuideSlug,
  normalizeVersionString,
  computeNextVersion,
} from '@/lib/exam-guides/versionManager';

export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/exam-guides
 * List all guides with filtering by status, search keyword, or specific exam & year.
 * Returns versionSummary when examSlug is provided.
 */
export async function GET(req: NextRequest) {
  try {
    const authResult = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authResult.authorized) {
      return NextResponse.json(
        { error: authResult.error || 'UNAUTHORIZED' },
        { status: authResult.error === 'MFA_REQUIRED_AAL2' ? 403 : 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status') as GuideStatus | null;
    const search = searchParams.get('search') || '';
    const examSlugParam = searchParams.get('examSlug');
    const examYearParam = searchParams.get('examYear');

    const supabase = await getAdminStorageClient();
    let query = supabase
      .from('exam_guides')
      .select('*')
      .order('updated_at', { ascending: false });

    if (examSlugParam) {
      query = query.eq('exam_slug', examSlugParam.toLowerCase().trim());
    }

    if (examYearParam) {
      query = query.eq('exam_year', Number(examYearParam));
    }

    if (status && ['draft', 'generated', 'review', 'published', 'archived'].includes(status)) {
      query = query.eq('status', status);
    }

    if (search.trim()) {
      query = query.or(`title.ilike.%${search.trim()}%,exam_slug.ilike.%${search.trim()}%`);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const records = (data || []) as ExamGuideRecord[];

    let versionSummary = null;
    if (examSlugParam) {
      const existingVersions = records.map((r) => r.version);
      const currentPublished =
        records.find((r) => r.is_current_published) ||
        records.find((r) => r.status === 'published') ||
        null;
      const existingDraft = records.find((r) => r.status === 'draft') || null;
      const nextSuggestedVersion = computeNextVersion(existingVersions, 'minor');
      const nextMajorVersion = computeNextVersion(existingVersions, 'major');

      versionSummary = {
        allVersions: existingVersions,
        currentPublished: currentPublished
          ? {
              id: currentPublished.id,
              version: currentPublished.version,
              title: currentPublished.title,
              slug: currentPublished.slug,
              status: currentPublished.status,
            }
          : null,
        existingDraft: existingDraft
          ? {
              id: existingDraft.id,
              version: existingDraft.version,
              title: existingDraft.title,
              slug: existingDraft.slug,
            }
          : null,
        nextSuggestedVersion,
        nextMajorVersion,
      };
    }

    return NextResponse.json({
      success: true,
      guides: records,
      versionSummary,
    });
  } catch (err: any) {
    console.error('[Admin Exam Guides GET] Error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}

/**
 * POST /api/admin/exam-guides
 * Create or update an exam guide draft from canonical exam or custom configuration.
 * Fully idempotent: Updates existing draft if slug matches, or auto-increments version if slug is published.
 */
export async function POST(req: NextRequest) {
  try {
    const authResult = await verifyAdminRequest({ permission: 'manage_content', request: req });
    if (!authResult.authorized) {
      return NextResponse.json(
        { error: authResult.error || 'UNAUTHORIZED' },
        { status: authResult.error === 'MFA_REQUIRED_AAL2' ? 403 : 401 }
      );
    }

    const body = await req.json();
    const {
      examSlug,
      title,
      subtitle,
      description,
      examYear = 2026,
      version = 'v1.0',
      enabledSections,
      dataSources,
    } = body;

    if (!examSlug || typeof examSlug !== 'string') {
      return NextResponse.json({ error: 'Valid examSlug is required.' }, { status: 400 });
    }

    const normalizedSlug = examSlug.toLowerCase().trim();
    let cleanVersion = normalizeVersionString(version || 'v1.0');
    let uniqueSlug = buildGuideSlug(normalizedSlug, Number(examYear), cleanVersion);

    // Generate comprehensive guide data
    const guideData = generateExamGuideContent(normalizedSlug, {
      year: Number(examYear),
      customTitle: title,
      customSubtitle: subtitle,
      enabledSections,
    });

    guideData.version = cleanVersion;
    if (guideData.metadata) {
      guideData.metadata.version = cleanVersion;
    }

    if (description) {
      guideData.metadata.shortDescription = description;
    }
    if (dataSources && Array.isArray(dataSources)) {
      guideData.dataSources = dataSources;
    }

    const supabase = await getAdminStorageClient();

    // Check if a record with this slug already exists (Idempotency & Version Collision Detection)
    const { data: existingRecord } = await supabase
      .from('exam_guides')
      .select('id, status, is_current_published, version')
      .eq('slug', uniqueSlug)
      .maybeSingle();

    if (existingRecord) {
      // Scenario A: Existing record is a DRAFT -> UPDATE IT (Safe for page refreshes & repeated saves)
      if (existingRecord.status === 'draft') {
        const { data: updatedRecord, error: updateErr } = await supabase
          .from('exam_guides')
          .update({
            title: title || guideData.metadata.title,
            subtitle: subtitle || guideData.metadata.subtitle,
            description: description || guideData.metadata.shortDescription,
            guide_data: guideData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existingRecord.id)
          .select()
          .single();

        if (updateErr) {
          console.error('[Admin Exam Guides POST] Draft Update Error:', updateErr);
          return NextResponse.json({ error: updateErr.message }, { status: 500 });
        }

        return NextResponse.json(
          {
            success: true,
            guide: updatedRecord,
            isUpdated: true,
            message: 'Existing draft updated successfully.',
          },
          { status: 200 }
        );
      }

      // Scenario B: Existing record is already PUBLISHED or ARCHIVED -> Auto-increment to next available unique version
      const { data: allSameExam } = await supabase
        .from('exam_guides')
        .select('version')
        .eq('exam_slug', normalizedSlug)
        .eq('exam_year', Number(examYear));

      const existingVersions = (allSameExam || []).map((r: any) => r.version);
      cleanVersion = computeNextVersion(existingVersions, 'minor');
      uniqueSlug = buildGuideSlug(normalizedSlug, Number(examYear), cleanVersion);
      guideData.version = cleanVersion;
      if (guideData.metadata) {
        guideData.metadata.version = cleanVersion;
      }
    }

    // Fetch canonical exam ID if available in public.exams
    const { data: examRow } = await supabase
      .from('exams')
      .select('id')
      .eq('slug', normalizedSlug)
      .maybeSingle();

    const isValidUuid =
      typeof authResult.userId === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(authResult.userId);

    const insertPayload = {
      exam_id: examRow?.id || null,
      exam_slug: normalizedSlug,
      title: title || guideData.metadata.title,
      subtitle: subtitle || guideData.metadata.subtitle,
      description: description || guideData.metadata.shortDescription,
      slug: uniqueSlug,
      exam_year: Number(examYear),
      version: cleanVersion,
      status: 'draft' as GuideStatus,
      is_current_published: false,
      guide_data: guideData,
      created_by: isValidUuid ? authResult.userId : null,
      data_source_mode: 'demo_sample',
      updated_at: new Date().toISOString(),
    };

    const { data: createdRecord, error: insertErr } = await supabase
      .from('exam_guides')
      .insert(insertPayload)
      .select()
      .single();

    if (insertErr) {
      console.error('[Admin Exam Guides POST] Database Insert Error:', insertErr);
      return NextResponse.json({ error: insertErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, guide: createdRecord }, { status: 201 });
  } catch (err: any) {
    console.error('[Admin Exam Guides POST] Error:', err);
    const userMessage = err?.message?.includes('fetch failed')
      ? 'Database connection failure. Please verify Supabase service connection.'
      : (err.message || 'Internal Server Error');
    return NextResponse.json({ error: userMessage }, { status: 500 });
  }
}
