import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { resolveOfficialDocumentUrl } from '@/lib/live-forms/documentUrlResolver';
import { LiveFormDocument } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * GET /api/live-forms/documents/resolve?slug=<slug>&docId=<docId>
 *
 * Public endpoint to resolve fresh, secure signed URLs for official documents
 * attached to published live government forms.
 */
export async function GET(req: NextRequest) {
  try {
    const slug = req.nextUrl.searchParams.get('slug');
    const docId = req.nextUrl.searchParams.get('docId');

    if (!slug || typeof slug !== 'string' || !docId || typeof docId !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Both "slug" and "docId" parameters are required.' },
        { status: 400 }
      );
    }

    const cleanSlug = slug.trim();
    const cleanDocId = docId.trim();

    // Fetch published live form
    const supabase = await createClient();
    const { data: form, error } = await supabase
      .from('live_forms')
      .select('id, title, status, documents')
      .eq('slug', cleanSlug)
      .not('status', 'in', '("draft","archived")')
      .not('publication_status', 'eq', 'draft')
      .maybeSingle();

    if (error || !form) {
      return NextResponse.json(
        { success: false, error: 'Published recruitment form not found.' },
        { status: 404 }
      );
    }

    const docList: LiveFormDocument[] = Array.isArray(form.documents) ? form.documents : [];
    const targetDoc = docList.find((d) => d.id === cleanDocId);

    if (!targetDoc) {
      return NextResponse.json(
        { success: false, error: 'Official document not found in recruitment record.' },
        { status: 404 }
      );
    }

    // Resolve document with fresh signed URL
    const resolved = await resolveOfficialDocumentUrl(targetDoc, { expiresInSeconds: 3600 });

    return NextResponse.json(
      {
        success: true,
        docId: cleanDocId,
        formSlug: cleanSlug,
        document: resolved,
      },
      {
        status: 200,
        headers: {
          'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        },
      }
    );
  } catch (err: any) {
    console.error('[DocumentResolveRoute] Unexpected error:', err);
    return NextResponse.json(
      { success: false, error: 'Failed to resolve official document URL.' },
      { status: 500 }
    );
  }
}
