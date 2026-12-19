import 'server-only';
import { cache } from 'react';
import { createClient } from '@/lib/supabase/server';

/** Published-or-not paper with its exam and questions, by slug (cached per request). */
export const getPyqPaperBySlug = cache(async (slug: string) => {

  const supabase = await createClient();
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
        explanation,
        explanation_hi,
        explanation_image_path,
        correct_option,
        difficulty,
        marks,
        negative_marks,
        source_page,
        status,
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

  if (error || !pyqPaper) {
    return null;
  }

  return pyqPaper;
});
