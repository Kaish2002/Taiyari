import { NextRequest, NextResponse } from 'next/server';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { verifyAdminRequest } from '@/lib/pyq/authGuard';
import { loadExamTaxonomyNodes } from '@/lib/pyq/taxonomyResolver';
import {
  buildReadPrompt,
  buildSuggestPrompt,
  buildTopicList,
  readPagesReply,
  readSuggestReply,
} from '@/lib/questions/aiQuestions';
import { AiError, askGemini } from '@/lib/questions/gemini';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const MAX_SUGGEST = 50;

/**
 * POST, with a few PDF pages (form: file, exam_id, stage_id, section_id): reads their questions.
 * POST, with JSON { exam_id, stage_id, section_id, questions }: suggests subject, topic and difficulty.
 * Nothing is saved; the admin checks the result on the upload page first.
 */
export async function POST(req: NextRequest) {
  try {
    const { authorized } = await verifyAdminRequest({ permission: 'manage_questions', request: req });
    if (!authorized) {
      return NextResponse.json({ success: false, error: 'Unauthorized: Admin privileges required.' }, { status: 403 });
    }

    const isPdf = (req.headers.get('content-type') || '').includes('multipart/form-data');
    const form = isPdf ? await req.formData() : null;
    const body = form ? Object.fromEntries(form) : await req.json().catch(() => ({}));

    const supabase = getPyqServerSupabase();
    const { data: exam } = await supabase.from('exams').select('id, name').eq('id', String(body.exam_id || '')).maybeSingle();
    if (!exam) return NextResponse.json({ success: false, error: 'Choose the exam first.' }, { status: 400 });
    const nodes = await loadExamTaxonomyNodes(supabase, exam.id);
    const topics = buildTopicList(nodes, String(body.stage_id || '') || null, String(body.section_id || '') || null);

    if (form) {
      const file = form.get('file');
      if (!(file instanceof File)) return NextResponse.json({ success: false, error: 'No PDF pages received.' }, { status: 400 });
      const pdf = Buffer.from(await file.arrayBuffer());
      if (pdf.subarray(0, 1024).indexOf('%PDF-') === -1) {
        return NextResponse.json({ success: false, error: 'This file is not a PDF.' }, { status: 400 });
      }
      const reply = await askGemini(buildReadPrompt(exam.name, topics), pdf);
      return NextResponse.json({ success: true, ...readPagesReply(reply, topics) });
    }

    const questions = (Array.isArray(body.questions) ? body.questions : []).slice(0, MAX_SUGGEST).map((q: any) => ({
      n: Number(q?.n),
      text: String(q?.text || '').slice(0, 3000),
      options: (Array.isArray(q?.options) ? q.options : []).slice(0, 5).map((o: unknown) => String(o || '').slice(0, 500)),
    }));
    if (questions.length === 0) return NextResponse.json({ success: true, suggestions: [] });
    const reply = await askGemini(buildSuggestPrompt(exam.name, topics, questions));
    return NextResponse.json({ success: true, suggestions: readSuggestReply(reply, topics) });
  } catch (err) {
    if (err instanceof AiError) {
      return NextResponse.json({ success: false, error: err.message, canRetry: err.canRetry }, { status: err.status });
    }
    console.error('[AI questions] Unexpected error:', err);
    return NextResponse.json({ success: false, error: 'Could not read the questions.' }, { status: 500 });
  }
}
