import 'server-only';
import { cache } from 'react';
import { addPublicAnswers } from '@/lib/questions/publicAnswers';
import { supabase } from '@/lib/supabase/client';

/** Published-or-not paper with its exam and questions, by slug (cached per request). */
export const getPyqPaperBySlug = cache(async (slug: string) => {
  const normalizedSlug = slug.trim().toLowerCase();

  const { data: pyqPaper, error } = await supabase
    .from('pyq_papers')
    .select(`
      id,
      title,
      slug,
      year,
      shift,
      tier,
      exam_date,
      pdf_storage_path,
      question_pdf_path,
      question_pdf_path_hi,
      allow_download,
      total_questions,
      total_marks,
      duration_minutes,
      has_answer_key,
      download_count,
      status,
      exam:exams(id, name, slug, description),
      questions (
        id,
        question_number,
        question_text,
        question_text_hi,
        question_image,
        difficulty,
        marks,
        negative_marks,
        source_page,
        status,
        section:exam_sections(id, name, slug),
        exam_topic:exam_topics(id, name, slug),
        question_options (
          id,
          option_key,
          option_text,
          option_text_hi,
          option_image
        )
      )
    `)
    .eq('slug', normalizedSlug)
    .maybeSingle();

  // The pages are cached, so an error must not pass for a missing paper
  if (error) throw error;
  if (!pyqPaper) return null;

  return { ...pyqPaper, questions: await addPublicAnswers(pyqPaper.questions) };
});

/**
 * Turn stored image references into URLs the browser can load: http(s) and
 * data: URLs pass through; storage paths in the private bucket get signed
 * URLs. Paths that cannot be signed are left out, so the UI hides them.
 */
export async function resolvePyqImageUrls(
  paths: string[],
  bucket = 'documents',
  expiresInSeconds = 4 * 60 * 60
): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const toSign: string[] = [];
  for (const p of paths) {
    if (/^(https?:|data:image\/)/i.test(p)) urls.set(p, p);
    else toSign.push(p);
  }
  if (toSign.length === 0) return urls;

  try {
    const { getPyqServerSupabase } = await import('@/lib/supabase/pyqServerClient');
    const { data, error } = await getPyqServerSupabase().storage.from(bucket).createSignedUrls(toSign, expiresInSeconds);
    if (error) throw error;
    for (const row of data ?? []) {
      if (row.path && row.signedUrl && !row.error) urls.set(row.path, row.signedUrl);
    }
  } catch (err) {
    console.warn('[PYQ] Could not sign question images:', err instanceof Error ? err.message : err);
  }
  return urls;
}
