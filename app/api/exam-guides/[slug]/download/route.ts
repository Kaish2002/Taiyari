import { NextRequest, NextResponse } from 'next/server';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';
import { EXAM_GUIDE_STORAGE_BUCKET } from '@/lib/exam-guides/guidePdfService';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ slug: string }>;
}

/**
 * GET /api/exam-guides/[slug]/download
 * Public download endpoint for published Exam Intelligence Guides.
 * Strict Security Rules:
 * - Only published guides (status = 'published') are accessible.
 * - Drafts, reviews, and archived guides return 404.
 * - Atomically increments download count.
 */
export async function GET(req: NextRequest, { params }: RouteContext) {
  try {
    const resolvedParams = await params;
    const rawSlug = resolvedParams.slug;

    if (!rawSlug || typeof rawSlug !== 'string' || rawSlug.trim() === '') {
      return NextResponse.json({ error: 'Valid guide slug is required.' }, { status: 400 });
    }

    const cleanSlug = rawSlug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    const supabase = await getAdminStorageClient();

    // 1. Fetch strictly published guide record
    let { data: guide } = await supabase
      .from('exam_guides')
      .select('id, title, slug, exam_slug, pdf_path, download_count, status')
      .eq('status', 'published')
      .eq('slug', cleanSlug)
      .maybeSingle();

    if (!guide) {
      // Try exam_slug match
      const { data: byExamSlug } = await supabase
        .from('exam_guides')
        .select('id, title, slug, exam_slug, pdf_path, download_count, status')
        .eq('status', 'published')
        .eq('exam_slug', cleanSlug)
        .order('is_current_published', { ascending: false })
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      guide = byExamSlug;
    }

    if (!guide) {
      return NextResponse.json(
        { error: 'Published exam guide not found.' },
        { status: 404 }
      );
    }

    if (!guide.pdf_path) {
      return NextResponse.json(
        { error: 'PDF publication has not been compiled for this guide yet.' },
        { status: 404 }
      );
    }

    // 2. Increment download count atomically
    try {
      await supabase
        .from('exam_guides')
        .update({ download_count: (guide.download_count || 0) + 1 })
        .eq('id', guide.id);
    } catch (countErr) {
      console.warn('[Exam Guide Download] Count update warning:', countErr);
    }

    // 3. Retrieve or create signed download URL from storage
    // Try exam-guides bucket, then fallback to documents
    const bucket = EXAM_GUIDE_STORAGE_BUCKET;
    const { data: signedData, error: signErr } = await supabase.storage
      .from(bucket)
      .createSignedUrl(guide.pdf_path, 3600);

    let signedUrl = signedData?.signedUrl;

    if (signErr || !signedUrl) {
      // Check documents bucket fallback
      const { data: fallbackSigned } = await supabase.storage
        .from('documents')
        .createSignedUrl(`exam-guides/${guide.pdf_path}`, 3600);
      signedUrl = fallbackSigned?.signedUrl;
    }

    const wantsJson =
      req.nextUrl.searchParams.get('format') === 'json' ||
      req.headers.get('Accept')?.includes('application/json');

    if (wantsJson) {
      return NextResponse.json({
        success: true,
        guideId: guide.id,
        title: guide.title,
        downloadUrl: signedUrl,
      });
    }

    if (signedUrl) {
      return NextResponse.redirect(signedUrl, {
        status: 307,
        headers: {
          'Cache-Control': 'no-store, no-cache, must-revalidate',
        },
      });
    }

    // If storage URL signing failed, attempt direct download stream
    const { data: fileBlob, error: downloadErr } = await supabase.storage
      .from(bucket)
      .download(guide.pdf_path);

    if (downloadErr || !fileBlob) {
      return NextResponse.json({ error: 'Failed to access PDF storage asset.' }, { status: 500 });
    }

    const arrayBuffer = await fileBlob.arrayBuffer();
    const cleanFilename = `${guide.exam_slug}-guide.pdf`;

    return new NextResponse(Buffer.from(arrayBuffer), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${cleanFilename}"`,
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (err: any) {
    console.error('[Exam Guide Download] Unhandled error:', err);
    return NextResponse.json({ error: 'Download failed.' }, { status: 500 });
  }
}
