import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { refreshPyqPages } from '@/lib/pyq/pageCache';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { MAX_PAPER_PDF_BYTES, PAPER_PDFS, isPaperPdfKind, isPdfPathOf, newPdfPath, paperPdfKinds } from '@/lib/pyq/paperPdfs';
import { isUuid } from '@/lib/utils/personalization';

export const dynamic = 'force-dynamic';

const BUCKET = 'documents';
const fail = (error: string, status = 400) => NextResponse.json({ success: false, error }, { status });
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** GET: all papers that are not archived, with how many questions each has. */
export async function GET(req: NextRequest) {
  const { authorized } = await verifyAdminRequest({ permission: 'manage_content', request: req });
  if (!authorized) return fail('Unauthorized: Admin privileges required.', 403);
  const { data, error } = await getPyqServerSupabase()
    .from('pyq_papers')
    .select(
      `id, admin_code, title, slug, year, shift, tier, exam_date, status, pdf_storage_path, question_pdf_path, question_pdf_path_hi, allow_download,
       exam:exams(id, name, slug), questions(count), drafts:questions(count)`
    )
    .neq('questions.status', 'archived')
    .eq('drafts.status', 'draft')
    .or('is_archived.is.null,is_archived.eq.false')
    .order('year', { ascending: false })
    .order('title');
  if (error) {
    console.error('[pyq papers] list failed:', error);
    return fail('The papers could not be loaded. Please try again.', 500);
  }
  return NextResponse.json({ success: true, papers: data });
}

/**
 * POST { action, ... }
 *   save    { id?, exam_id, title, year, shift, tier, exam_date, allow_download }: adds a draft paper or changes one
 *   upload  { id, kind, size }: a one-time link to send a PDF straight to storage (it is too big for this server)
 *   attach  { id, kind, path }: checks the sent file and puts it on the paper
 *   detach  { id, kind }: takes a PDF off the paper
 *   delete  { id }: deletes the paper and its uploaded PDFs; its questions stay in the bank
 */
export async function POST(req: NextRequest) {
  const { authorized } = await verifyAdminRequest({ permission: 'manage_content', request: req });
  if (!authorized) return fail('Unauthorized: Admin privileges required.', 403);
  const body = await req.json().catch(() => ({}));
  const { action, id, kind } = body;

  try {
    const supabase = getPyqServerSupabase();

    if (action === 'save') {
      const title = text(body.title, 200);
      const year = Number(body.year);
      if (!title) return fail('Give the paper a title.');
      if (!isUuid(body.exam_id)) return fail('Choose the exam.');
      if (!Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 1) return fail('Enter the exam year, for example 2024.');
      const examDate = text(body.exam_date, 10);
      if (examDate && !/^\d{4}-\d{2}-\d{2}$/.test(examDate)) return fail('Choose the exam date again.');
      const record = {
        title,
        year,
        exam_id: body.exam_id,
        // The column does not take null; empty means the exam has no shifts
        shift: text(body.shift, 50),
        tier: text(body.tier, 50) || null,
        exam_date: examDate || null,
        allow_download: body.allow_download !== false,
        updated_at: new Date().toISOString(),
      };
      if (id) {
        if (!isUuid(id)) return fail('Unknown paper.');
        const { data, error } = await supabase.from('pyq_papers').update(record).eq('id', id).select('id, slug').maybeSingle();
        if (error) throw error;
        if (!data) return fail('This paper no longer exists.', 404);
        revalidatePath(`/pyqs/${data.slug}`);
        refreshPyqPages();
        return NextResponse.json({ success: true, id: data.id });
      }
      const base = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'pyq-paper';
      const { data: taken, error: takenErr } = await supabase.from('pyq_papers').select('id').eq('slug', base).maybeSingle();
      if (takenErr) throw takenErr;
      const { data, error } = await supabase
        .from('pyq_papers')
        .insert({ ...record, slug: taken ? `${base}-${Date.now()}` : base, status: 'draft', pdf_storage_path: '', has_answer_key: false, total_questions: 0 })
        .select('id')
        .single();
      if (error) throw error;
      return NextResponse.json({ success: true, id: data.id });
    }

    if (action === 'delete') {
      if (!isUuid(id)) return fail('Unknown paper.');
      const { data, error } = await supabase.from('pyq_papers').delete().eq('id', id).select('question_pdf_path, question_pdf_path_hi, pdf_storage_path');
      if (error) throw error;
      const files = (data || []).flatMap((p) => paperPdfKinds(p).map((k) => p[PAPER_PDFS[k].column] as string).filter((path, i) => isPdfPathOf(path, id, paperPdfKinds(p)[i])));
      if (files.length > 0) {
        const { error: fileErr } = await supabase.storage.from(BUCKET).remove(files);
        if (fileErr) console.warn('[pyq papers] PDFs of a deleted paper not removed:', fileErr.message);
      }
      refreshPyqPages();
      return NextResponse.json({ success: true });
    }

    if (!isUuid(id) || !isPaperPdfKind(kind)) return fail('Unknown paper or PDF.');
    const column = PAPER_PDFS[kind].column;
    const { data: paper, error: paperErr } = await supabase
      .from('pyq_papers')
      .select('id, slug, status, storage_bucket, question_pdf_path, question_pdf_path_hi, pdf_storage_path')
      .eq('id', id)
      .maybeSingle();
    if (paperErr) throw paperErr;
    if (!paper) return fail('This paper no longer exists.', 404);

    if (action === 'upload') {
      if (!(Number(body.size) > 0) || Number(body.size) > MAX_PAPER_PDF_BYTES) return fail('The PDF must be smaller than 50 MB.');
      const path = newPdfPath(id, kind, randomUUID());
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
      if (error) throw error;
      return NextResponse.json({ success: true, path, token: data.token });
    }

    if (action !== 'attach' && action !== 'detach') return fail('Unknown action.');
    let next: string | null = null;
    if (action === 'attach') {
      if (!isPdfPathOf(body.path, id, kind)) return fail('Unknown file.');
      const { data: link, error } = await supabase.storage.from(BUCKET).createSignedUrl(body.path, 60);
      if (error) return fail('The PDF did not arrive. Please upload it again.');
      // Only the first kilobyte is needed; the abort ends the transfer if storage sends more
      const stop = new AbortController();
      const start = await fetch(link.signedUrl, { headers: { Range: 'bytes=0-1023' }, cache: 'no-store', signal: stop.signal });
      const first = start.ok ? (await start.body?.getReader().read())?.value : undefined;
      stop.abort();
      if (!first || !Buffer.from(first).subarray(0, 1024).includes('%PDF-')) {
        await supabase.storage.from(BUCKET).remove([body.path]);
        return fail('This file is not a PDF. Choose the PDF of the paper.');
      }
      next = body.path;
    } else if (paper.status === 'published') {
      const other = paperPdfKinds(paper).some((k) => k !== kind);
      const { count, error } = await supabase.from('questions').select('id', { count: 'exact', head: true }).eq('pyq_paper_id', id).eq('status', 'published');
      if (error) throw error;
      if (!other && !count) return fail('This is the only thing students can open on this live paper. Take the paper offline first, or add another PDF.');
    }

    const old = paper[column] as string | null;
    const { error } = await supabase
      .from('pyq_papers')
      // pdf_storage_path does not take null
      .update({ [column]: next ?? (kind === 'solved' ? '' : null), ...(next && { storage_bucket: BUCKET }), updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) throw error;
    // Older files may also belong to an earlier import; those are left alone
    if (isPdfPathOf(old, id, kind) && old !== next) {
      const { error: oldErr } = await supabase.storage.from(BUCKET).remove([old]);
      if (oldErr) console.warn('[pyq papers] old PDF not removed:', oldErr.message);
    }
    revalidatePath(`/pyqs/${paper.slug}`);
    refreshPyqPages();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[pyq papers] failed:', err);
    return fail('That did not work. Please try again.', 500);
  }
}
