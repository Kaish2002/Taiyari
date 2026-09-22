import type { Metadata } from 'next';
import { createClient } from '@/lib/supabase/server';
import { PyqPaperViewer } from '@/components/pyq/PyqPaperViewer';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { ExtractedQuestionData } from '@/lib/pyq/types';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript, SITE_NAME, sanitizeCanonicalUrl } from '@/lib/seo';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

async function getPyqPaperBySlug(slug: string) {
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
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const pyqPaper = await getPyqPaperBySlug(slug);

  if (!pyqPaper) {
    return constructMetadata({
      title: 'Previous Year Paper — TaiyariBook',
      description: 'The requested Previous Year Question (PYQ) paper is currently being digitized and verified.',
      canonicalPath: `/pyqs/${slug}`,
      noIndex: true,
    });
  }

  const examObj: any = Array.isArray(pyqPaper.exam) ? pyqPaper.exam[0] : pyqPaper.exam;
  const examName = examObj?.name || 'Competitive Exam';
  const title = `${pyqPaper.title} with Official Solutions — TaiyariBook`;
  const description = `Practice ${pyqPaper.title} with verified official answer key, step-by-step bilingual explanations, and download free PDF.`;

  return constructMetadata({
    title,
    description,
    canonicalPath: `/pyqs/${pyqPaper.slug}`,
    type: 'article',
    keywords: [
      `${examName} PYQ`,
      `${examName} ${pyqPaper.year} Paper`,
      `${examName} Solved Paper`,
      `${examName} Answer Key`,
      'Previous Year Questions',
    ],
  });
}

export default async function PYQDetailPermalinkPage({ params }: PageProps) {
  const { slug } = await params;
  const pyqPaper = await getPyqPaperBySlug(slug);

  // If paper not found, unpublished, or has 0 verified questions, show clean Coming Soon
  const rawQuestions = (pyqPaper?.questions || []).filter((q: any) => q.status !== 'archived');
  const isReady = pyqPaper && pyqPaper.status === 'published' && rawQuestions.length > 0;

  if (!isReady) {
    const paperTitle = pyqPaper?.title || `Previous Year Paper (${slug.replace(/-/g, ' ')})`;
    const breadcrumbJsonLd = getBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Practice', url: '/pyqs' },
      { name: 'Previous Year Question Papers', url: '/pyqs' },
    ]);

    return (
      <>
        <JsonLdScript data={breadcrumbJsonLd} />
        <SectionComingSoon
          title={paperTitle}
          subtitle="High-quality exam content is being prepared. Stay tuned."
          description="This examination paper is currently undergoing OCR extraction and academic verification against official answer keys."
        />
      </>
    );
  }

  const examObj: any = Array.isArray(pyqPaper.exam) ? pyqPaper.exam[0] : pyqPaper.exam;
  const examName = examObj?.name || 'Competitive Exam';
  const examSlug = examObj?.slug || 'exam';
  const formattedTier = (pyqPaper.tier || 'Tier 1').replace(/-/g, ' ').toUpperCase();
  const formattedShift = (pyqPaper.shift || 'Shift 1').replace(/-/g, ' ');

  rawQuestions.sort((a: any, b: any) => (a.question_number || 0) - (b.question_number || 0));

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
      year: pyqPaper.year,
      tier: pyqPaper.tier || formattedTier,
      date: pyqPaper.exam_date || '',
      shift: pyqPaper.shift || formattedShift,
      subject: q.subject_id || 'General Awareness',
      section: 'Official Examination Section',
      question_number: q.question_number || 1,
      question_text: q.question_text,
      question_text_hi: q.question_text_hi || null,
      options: optsObj,
      options_hi: Object.keys(optsHiObj).length > 0 ? optsHiObj : null,
      correct_option: q.correct_option || 'A',
      explanation: q.explanation || 'Official verified step-by-step solution.',
      explanation_hi: q.explanation_hi || null,
      topic: q.topic_id || 'General Section',
      difficulty: q.difficulty || 'medium',
      source_page: q.source_page || 1,
      confidence: q.ai_confidence || 1.0,
      question_image: q.question_image || null,
      explanation_image: q.explanation_image_path || null,
    };
  });

  const canonicalPath = `/pyqs/${pyqPaper.slug}`;
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'PYQs', url: '/pyqs' },
    { name: examName, url: `/exams/${examSlug}/pyq` },
    { name: `${pyqPaper.year} ${formattedTier} (${formattedShift})`, url: canonicalPath },
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemPage',
    name: pyqPaper.title,
    description: `Official solved PYQ paper of ${examName} ${pyqPaper.year} with verified step-by-step explanations.`,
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
        year={pyqPaper.year}
        tier={formattedTier}
        date={pyqPaper.exam_date || `${pyqPaper.year}`}
        shift={formattedShift}
        questions={questions}
        paperId={pyqPaper.id}
        hasPdf={Boolean(pyqPaper.pdf_storage_path)}
        downloadCount={pyqPaper.download_count || 0}
      />
    </>
  );
}
