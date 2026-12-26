import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { addPublicAnswers } from '@/lib/questions/publicAnswers';
import { supabase } from '@/lib/supabase/client';
import { PyqPaperViewer } from '@/components/pyq/PyqPaperViewer';
import { paperDurationMinutes, paperTotalMarks } from '@/lib/pyq/marking';
import { paperPdfKinds } from '@/lib/pyq/paperPdfs';
import { ExtractedQuestionData } from '@/lib/pyq/types';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript, SITE_NAME, sanitizeCanonicalUrl } from '@/lib/seo';

// Cached whole and refreshed at most every 5 minutes. The client below reads no cookies, which keeps it that way.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

interface PageProps {
  params: Promise<{
    slug: string;
    year: string;
    tier: string;
    shift: string;
  }>;
}

const PYQ_PAPER_WITH_QUESTIONS_SELECT = `
  id,
  exam_id,
  title,
  slug,
  year,
  shift,
  tier,
  exam_date,
  pdf_storage_path,
  allow_download,
  total_questions,
  total_marks,
  duration_minutes,
  has_answer_key,
  download_count,
  status,
  questions (
    id,
    question_number,
    section_id,
    exam_topic_id,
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
`;

async function getPyqPaperData(slug: string, year: string, tier: string, shift: string) {
  const yearNum = parseInt(year, 10);
  const tierSlug = tier.toLowerCase();
  const shiftSlug = shift.toLowerCase();
  const paperSlug = `${slug}-pyq-${yearNum}-${tierSlug}-${shiftSlug}`;

  let { data: exam, error: examError } = await supabase
    .from('exams')
    .select('id, name, slug, description')
    .eq('slug', slug)
    .maybeSingle();

  // An error must not be cached as a missing paper
  if (examError) throw examError;

  // 1. Try exact slug match
  let { data: pyqPaper, error: paperError } = await supabase
    .from('pyq_papers')
    .select(PYQ_PAPER_WITH_QUESTIONS_SELECT)
    .eq('slug', paperSlug)
    .eq('status', 'published')
    .eq('is_archived', false)
    .maybeSingle();

  if (paperError) throw paperError;

  // 2. Try prefix match (in case date was appended, e.g. -12-sept)
  if (!pyqPaper) {
    const { data: prefixPapers, error } = await supabase
      .from('pyq_papers')
      .select(PYQ_PAPER_WITH_QUESTIONS_SELECT)
      .ilike('slug', `${paperSlug}%`)
      .eq('status', 'published')
      .eq('is_archived', false)
      .limit(1);

    if (error) throw error;
    if (prefixPapers && prefixPapers.length > 0) {
      pyqPaper = prefixPapers[0];
    }
  }

  // 3. Try match by exam_id + year + tier + shift
  if (!pyqPaper && exam) {
    const tierName = tier.replace(/-/g, ' ');
    const shiftName = shift.replace(/-/g, ' ');
    const { data: matchedPapers, error } = await supabase
      .from('pyq_papers')
      .select(PYQ_PAPER_WITH_QUESTIONS_SELECT)
      .eq('exam_id', exam.id)
      .eq('year', yearNum)
      .eq('status', 'published')
      .eq('is_archived', false)
      .ilike('tier', `%${tierName}%`)
      .ilike('shift', `%${shiftName}%`)
      .limit(1);

    if (error) throw error;
    if (matchedPapers && matchedPapers.length > 0) {
      pyqPaper = matchedPapers[0];
    }
  }

  // 4. If slug is 'ssc' and no paper matched, try resolving to 'ssc-cgl'
  if (!pyqPaper && slug === 'ssc') {
    const { data: sscCglPaper, error } = await supabase
      .from('pyq_papers')
      .select(PYQ_PAPER_WITH_QUESTIONS_SELECT)
      .ilike('slug', `ssc-cgl-pyq-${yearNum}-${tierSlug}-${shiftSlug}%`)
      .eq('status', 'published')
      .eq('is_archived', false)
      .limit(1);

    if (error) throw error;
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

  if (pyqPaper) pyqPaper.questions = await addPublicAnswers(pyqPaper.questions as any[]);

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

  const rawQuestions = (pyqPaper.questions || []).filter(
    (q: any) => q.status === 'published'
  );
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
    const optsImgObj: Record<string, string> = {};
    if (q.question_options) {
      const sortedOpts = [...q.question_options].sort((a: any, b: any) =>
        (a.option_key || '').localeCompare(b.option_key || '')
      );
      sortedOpts.forEach((opt: any) => {
        optsObj[opt.option_key] = opt.option_text;
        if (opt.option_text_hi) {
          optsHiObj[opt.option_key] = opt.option_text_hi;
        }
        if (opt.option_image) {
          optsImgObj[opt.option_key] = opt.option_image;
        }
      });
    }

    const sectionName = q.section?.name || 'General Awareness';
    const topicName = q.exam_topic?.name || 'Miscellaneous';

    return {
      exam: examName,
      year: yearNum,
      tier: pyqPaper.tier || formattedTier,
      date: pyqPaper.exam_date || '',
      shift: pyqPaper.shift || formattedShift,
      subject: sectionName,
      section: sectionName,
      question_number: q.question_number || 1,
      question_text: q.question_text,
      question_text_hi: q.question_text_hi || null,
      question_image: q.question_image || undefined,
      options: optsObj,
      options_hi: Object.keys(optsHiObj).length > 0 ? optsHiObj : null,
      option_images: Object.keys(optsImgObj).length > 0 ? optsImgObj : undefined,
      correct_option: q.correct_option || '',
      explanation: q.explanation || '',
      explanation_hi: q.explanation_hi || null,
      explanation_image: q.explanation_image_path || undefined,
      topic: topicName,
      difficulty: q.difficulty || 'medium',
      source_page: q.source_page || 1,
      confidence: q.ai_confidence || 1.0,
    };
  });

  const paperInfo = { examSlug: exam.slug, tier: pyqPaper.tier, shift: pyqPaper.shift, title: pyqPaper.title, year: yearNum };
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
        date={pyqPaper.exam_date || undefined}
        shift={formattedShift}
        questions={questions}
        paperId={pyqPaper.id}
        pdfs={pyqPaper.allow_download !== false ? paperPdfKinds(pyqPaper) : []}
        totalMarks={paperTotalMarks(questions.length, paperInfo)}
        durationMinutes={paperDurationMinutes(pyqPaper.duration_minutes, paperInfo)}
      />
    </>
  );
}
