import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { isStudyFilePath } from '@/lib/study-materials/fileLink';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });
const unavailable = () => fail('This file is not available.', 404);

/**
 * GET /api/study-materials/[slug]/file opens a study file; ?download=1 saves it.
 * Anyone may have a published file. Drafts are for admins only.
 */
export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const supabase = getPyqServerSupabase();
    const { data: item, error } = await supabase
      .from('study_materials')
      .select('id, slug, status, is_downloadable, file_storage_path, download_count')
      .eq('slug', slug)
      .maybeSingle();
    if (error) throw error;
    if (!item || !isStudyFilePath(item.file_storage_path)) return unavailable();

    if (item.status !== 'published') {
      const { authorized } = await verifyAdminRequest({ permission: 'manage_content' });
      if (!authorized) return unavailable();
    }

    const download = req.nextUrl.searchParams.get('download') === '1';
    if (download && !item.is_downloadable) return fail('This file can be read but not downloaded.', 403);

    const extension = item.file_storage_path.split('.').pop();
    const { data: link, error: linkErr } = await supabase.storage
      .from('documents')
      .createSignedUrl(item.file_storage_path, 3600, download ? { download: `${item.slug}.${extension}` } : undefined);
    if (linkErr || !link?.signedUrl) return unavailable();

    if (download) {
      const { error: countErr } = await supabase
        .from('study_materials')
        .update({ download_count: (item.download_count || 0) + 1 })
        .eq('id', item.id);
      if (countErr) console.warn('[study materials] download not counted:', countErr.message);
    }

    return NextResponse.redirect(link.signedUrl, { status: 307, headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[study materials] file failed:', err);
    return fail('That did not work. Please try again.', 500);
  }
}
