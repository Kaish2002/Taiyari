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

  let { data: exam } = await supabase
    .from('exams')
    .select('id, name, slug, description')
    .eq('slug', slug)
    .maybeSingle();

  // 1. Try exact slug match
  let { data: pyqPaper } = await supabase
    .from('pyq_papers')
    .select(`
      id,
      exam_id,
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
    .eq('slug', paperSlug)
    .maybeSingle();

  // 2. Try prefix match (in case date was appended, e.g. -12-sept)
  if (!pyqPaper) {
    const { data: prefixPapers } = await supabase
      .from('pyq_papers')
      .select(`
        id,
        exam_id,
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
      .ilike('slug', `${paperSlug}%`)
      .limit(1);

    if (prefixPapers && prefixPapers.length > 0) {
      pyqPaper = prefixPapers[0];
    }
  }

  // 3. Try match by exam_id + year + tier + shift
  if (!pyqPaper && exam) {
    const tierName = tier.replace(/-/g, ' ');
    const shiftName = shift.replace(/-/g, ' ');
    const { data: matchedPapers } = await supabase
      .from('pyq_papers')
      .select(`
        id,
        exam_id,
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
      .eq('exam_id', exam.id)
      .eq('year', yearNum)
      .ilike('tier', `%${tierName}%`)
      .ilike('shift', `%${shiftName}%`)
      .limit(1);

    if (matchedPapers && matchedPapers.length > 0) {
      pyqPaper = matchedPapers[0];
    }
  }

  // 4. If slug is 'ssc' and no paper matched, try resolving to 'ssc-cgl'
  if (!pyqPaper && slug === 'ssc') {
    const { data: sscCglPaper } = await supabase
      .from('pyq_papers')
      .select(`
        id,
        exam_id,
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
      .ilike('slug', `ssc-cgl-pyq-${yearNum}-${tierSlug}-${shiftSlug}%`)
      .limit(1);

    if (sscCglPaper && sscCglPaper.length > 0) {
      pyqPaper = sscCglPaper[0];
    }
  }

  // If exam wasn't found or pyqPaper is from another exam, load its real exam
  if (pyqPaper?.exam_id && (!exam || exam.id !== pyqPaper.exam_id)) {
    const { data: realExam } = await supabase
      .from('exams')
      .select('id, name, slug, description')
      .eq('id', pyqPaper.exam_id)
      .maybeSingle();
    if (realExam) exam = realExam;
  }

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

import { SectionComingSoon } from '@/components/ui/SectionComingSoon';

export default async function PublishedPyqPage({ params }: PageProps) {
  const { slug, year, tier, shift } = await params;
  const { exam, pyqPaper, yearNum } = await getPyqPaperData(slug, year, tier, shift);

  if (!exam || !pyqPaper) {
    notFound();
  }

  const examName = exam.name || slug.replace(/-/g, ' ').toUpperCase();
  const formattedTier = (pyqPaper.tier || tier).replace(/-/g, ' ').toUpperCase();
  const formattedShift = (pyqPaper.shift || shift).replace(/-/g, ' ');

  const rawQuestions = (pyqPaper.questions || []).filter((q: any) => q.status !== 'archived');
  rawQuestions.sort((a: any, b: any) => (a.question_number || 0) - (b.question_number || 0));

  if (rawQuestions.length === 0) {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
        <SectionComingSoon
          title={`${examName} ${yearNum} ${formattedTier} (${formattedShift})`}
          subtitle="Official shift paper questions and solutions are being prepared by our academic team. In the meantime, explore currently active job openings on Live Forms."
          backUrl={`/exams/${slug}`}
          backText={`Back to ${examName} Hub`}
        />
      </div>
    );
  }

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
