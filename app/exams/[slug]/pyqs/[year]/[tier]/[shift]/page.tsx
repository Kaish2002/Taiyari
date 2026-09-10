import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { PyqPaperViewer } from '@/components/pyq/PyqPaperViewer';
import { ExtractedQuestionData } from '@/lib/pyq/types';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript, SITE_NAME, sanitizeCanonicalUrl } from '@/lib/seo';

interface PageProps {
  params: Promise<{
    slug: string;
    year: string;
    tier: string;
    shift: string;
  }>;
}

async function getPyqPaperData(slug: string, year: string, tier: string, shift: string) {
  const supabase = await createClient();
  const yearNum = parseInt(year, 10);
  const tierSlug = tier.toLowerCase();
  const shiftSlug = shift.toLowerCase();
  const paperSlug = `${slug}-pyq-${yearNum}-${tierSlug}-${shiftSlug}`;

  const [{ data: exam }, { data: pyqPaper }] = await Promise.all([
    supabase.from('exams').select('id, name, slug, description').eq('slug', slug).maybeSingle(),
    supabase.from('pyq_papers').select(`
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
        question_options (
          id,
          option_key,
          option_text,
          option_text_hi,
          option_image
        )
      )
    `).eq('slug', paperSlug).maybeSingle(),
  ]);

  return { exam, pyqPaper, yearNum, tierSlug, shiftSlug };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug, year, tier, shift } = await params;
  const { exam, pyqPaper, yearNum } = await getPyqPaperData(slug, year, tier, shift);

  if (!exam || !pyqPaper) {
    return constructMetadata({
      title: 'PYQ Shift Paper Not Found — TaiyariBook',
      description: 'The requested previous year shift question paper was not found on TaiyariBook.',
      canonicalPath: `/exams/${slug}/pyqs/${year}/${tier}/${shift}`,
      noIndex: true,
    });
  }

  const examName = exam.name || slug.replace(/-/g, ' ').toUpperCase();
  const formattedTier = tier.replace(/-/g, ' ').toUpperCase();
  const formattedShift = shift.replace(/-/g, ' ');

  const title = `${examName} ${yearNum} ${formattedTier} (${formattedShift}) Solved Paper with Official Solutions`;
  const description = `View authentic solved question paper for ${examName} ${yearNum} ${formattedTier} (${formattedShift}) with official answer keys, step-by-step verified solutions, and chapter breakdowns on TaiyariBook.`;

  return constructMetadata({
    title,
    description,
    canonicalPath: `/exams/${slug}/pyqs/${year}/${tier}/${shift}`,
    type: 'article',
    keywords: [
      `${examName} ${yearNum} PYQ`,
      `${examName} ${formattedTier} Question Paper`,
      `${examName} ${formattedShift} Solved Paper`,
      `${examName} Answer Key ${yearNum}`,
    ],
  });
}

export default async function PublishedPyqPage({ params }: PageProps) {
  const { slug, year, tier, shift } = await params;
  const { exam, pyqPaper, yearNum } = await getPyqPaperData(slug, year, tier, shift);

  if (!exam || !pyqPaper) {
    notFound();
  }

  const examName = exam.name || slug.replace(/-/g, ' ').toUpperCase();
  const formattedTier = (pyqPaper.tier || tier).replace(/-/g, ' ').toUpperCase();
  const formattedShift = (pyqPaper.shift || shift).replace(/-/g, ' ');

  const rawQuestions = pyqPaper.questions || [];
  const questions: ExtractedQuestionData[] = rawQuestions.map((q: any) => {
    const optsObj: Record<string, string> = {};
    const optsHiObj: Record<string, string> = {};
    if (q.question_options) {
      q.question_options.forEach((opt: any) => {
        optsObj[opt.option_key] = opt.option_text;
        if (opt.option_text_hi) {
          optsHiObj[opt.option_key] = opt.option_text_hi;
        }
      });
    }

    return {
      exam: examName,
      year: yearNum,
      tier: pyqPaper.tier || formattedTier,
      date: pyqPaper.exam_date || '',
      shift: pyqPaper.shift || formattedShift,
      subject: q.subject_id || 'General Awareness',
      section: 'General Knowledge',
      question_number: q.question_number || 1,
      question_text: q.question_text,
      question_text_hi: q.question_text_hi || null,
      options: optsObj,
      options_hi: Object.keys(optsHiObj).length > 0 ? optsHiObj : null,
      correct_option: q.correct_option || 'A',
      explanation: q.explanation || 'Step-by-step verified answer solution.',
      explanation_hi: q.explanation_hi || null,
      topic: q.topic_id || 'General Ability',
      difficulty: q.difficulty || 'medium',
      source_page: q.source_page || 1,
      confidence: q.ai_confidence || 1.0,
    };
  });

  const canonicalPath = `/exams/${slug}/pyqs/${year}/${tier}/${shift}`;
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: examName, url: `/exams/${slug}` },
    { name: 'PYQs', url: `/exams/${slug}/pyq` },
    { name: `${yearNum} ${formattedTier}`, url: canonicalPath },
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemPage',
    name: `${examName} ${yearNum} ${formattedTier} (${formattedShift}) Solved Paper`,
    description: `Official solved PYQ paper of ${examName} ${yearNum} with verified step-by-step explanations.`,
    url: sanitizeCanonicalUrl(canonicalPath),
    provider: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: sanitizeCanonicalUrl('/'),
    },
  };

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={jsonLd} />

      <PyqPaperViewer
        examName={examName}
        year={yearNum}
        tier={formattedTier}
        date={pyqPaper.exam_date || `${yearNum}`}
        shift={formattedShift}
        questions={questions}
        paperId={pyqPaper.id}
        hasPdf={Boolean(pyqPaper.pdf_storage_path)}
        downloadCount={pyqPaper.download_count || 0}
      />
    </>
  );
}
