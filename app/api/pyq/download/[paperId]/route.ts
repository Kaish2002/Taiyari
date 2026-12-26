import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { getAdminStorageClient } from '@/lib/supabase/adminStorageClient';
import { PAPER_PDFS, isPaperPdfKind, paperPdfKinds } from '@/lib/pyq/paperPdfs';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{ paperId: string }>;
}

/**
 * GET /api/pyq/download/[paperId]
 * Public endpoint for the PDFs of a published PYQ paper.
 * ?type=paper (questions only), paper_hi (the same in Hindi) or solved (with solutions); without it, the solved one if there is one.
 * ?view=1&format=json gives the link the paper page draws from. It is not a download, so it is
 * not counted and also works when downloads are switched off for the paper. ?view=1 on its own
 * is an ordinary download. (Anyone who can read a file can still save it; the switch hides the
 * download, it does not protect the file.)
 * Securely generates a temporary signed URL for the private 'documents' bucket
 * and redirects (or returns JSON) while incrementing the download count.
 *
 * Security Controls:
 * - Strictly accessible ONLY for published pyq_papers records (status = 'published').
 * - Processing jobs and draft/unpublished papers return 404 Not Found.
 * - Strict parameter sanitization prevents query injection.
 * - Time-limited signed URLs (1800s); no permanent signed URLs stored.
 * - Server errors do not leak internal system details in production.
 */
export async function GET(req: NextRequest, { params }: RouteContext) {
  try {
    const resolvedParams = await params;
    const rawId = resolvedParams.paperId;

    if (!rawId || typeof rawId !== 'string' || rawId.trim() === '') {
      return NextResponse.json({ error: 'Valid paper identifier is required.' }, { status: 400 });
    }

    // Sanitize identifier to prevent injection
    const paperIdentifier = rawId.trim().replace(/[^a-zA-Z0-9_-]/g, '');
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(paperIdentifier);
    const supabase = getPyqServerSupabase();

    // 1. Fetch paper strictly from pyq_papers table with status = 'published'
    let query = supabase
      .from('pyq_papers')
      .select('id, title, slug, question_pdf_path, question_pdf_path_hi, pdf_storage_path, allow_download, storage_bucket, download_count, status')
      .eq('status', 'published');

    if (isUuid) {
      query = query.eq('id', paperIdentifier);
    } else {
      query = query.eq('slug', paperIdentifier);
    }

    const { data: paper } = await query.maybeSingle();

    // 2. Reject if no published paper found (drafts, jobs, and non-existent IDs return 404)
    if (!paper) {
      return NextResponse.json({ error: 'Solved question paper not found.' }, { status: 404 });
    }

    // 4. Verify that a solved PDF is actually attached
    const kinds = paperPdfKinds(paper);
    const asked = req.nextUrl.searchParams.get('type');
    const kind = isPaperPdfKind(asked) ? asked : kinds.includes('solved') ? 'solved' : 'paper';
    if (!kinds.includes(kind)) {
      return NextResponse.json(
        { error: 'This PDF is not available for this paper.' },
        { status: 404 }
      );
    }

    const wantsJson =
      req.nextUrl.searchParams.get('format') === 'json' ||
      req.headers.get('Accept')?.includes('application/json');

    const isView = Boolean(wantsJson) && req.nextUrl.searchParams.get('view') === '1';
    if (!isView && !paper.allow_download) {
      return NextResponse.json({ error: 'This paper can be read on the site but not downloaded.' }, { status: 403 });
    }

    // 5. A temporary link. While reading, pages are fetched from it as the student scrolls.
    const bucket = paper.storage_bucket || 'documents';
    const expiresInSeconds = isView ? 4 * 60 * 60 : 1800;
    const { data: link, error: linkErr } = await supabase.storage
      .from(bucket)
      .createSignedUrl(
        paper[PAPER_PDFS[kind].column] as string,
        expiresInSeconds,
        wantsJson ? undefined : { download: `${paper.slug}${PAPER_PDFS[kind].fileSuffix}.pdf` }
      );
    if (linkErr || !link?.signedUrl) throw linkErr || new Error('No signed link');
    const signedUrl = link.signedUrl;

    // 6. Increment download count only after signed URL generation succeeds
    if (!isView) try {
      const adminClient = await getAdminStorageClient();
      await adminClient
        .from('pyq_papers')
        .update({ download_count: (paper.download_count || 0) + 1 })
        .eq('id', paper.id);
    } catch (countErr) {
      console.warn('[PYQ Download] Could not increment download count:', countErr);
    }

    // 7. JSON for the page, redirect for a download
    if (wantsJson) {
      return NextResponse.json({
        success: true,
        paperId: paper.id,
        title: paper.title,
        downloadUrl: signedUrl,
        expiresInSeconds,
        allowDownload: Boolean(paper.allow_download),
      });
    }

    // Redirect browser directly to the signed URL
    return NextResponse.redirect(signedUrl, {
      status: 307,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    });
  } catch (err: any) {
    console.error('[PYQ Download] Unhandled error:', err);
    return NextResponse.json(
      {
        error: 'Failed to process document download request.',
        details: process.env.NODE_ENV === 'development' ? err.message : undefined,
      },
      { status: 500 }
    );
  }
}
