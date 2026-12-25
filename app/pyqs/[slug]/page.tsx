import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPyqPaperBySlug, resolvePyqImageUrls } from '@/lib/pyq/paperData';
import { PyqPaperViewer } from '@/components/pyq/PyqPaperViewer';
import { PyqAnswerKey } from '@/components/pyq/PyqAnswerKey';
import { PyqPaperPage } from '@/components/pyq/PyqPaperPage';
import { paperPdfKinds, pickPaperView } from '@/lib/pyq/paperPdfs';
import { toAttemptQuestions } from '@/lib/pyq/attempt';
import { examTheme, markingLabel } from '@/lib/pyq/examTheme';
import { paperDurationMinutes, paperTotalMarks } from '@/lib/pyq/marking';
import { paperSessionLabel } from '@/lib/pyq/library';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { ExtractedQuestionData } from '@/lib/pyq/types';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript, SITE_NAME, sanitizeCanonicalUrl } from '@/lib/seo';
import { paperText } from '@/lib/pageTitles';

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
  searchParams: Promise<{ view?: string | string[] }>;
}

/** Exams are named after the coming year ("NEET UG 2026"), which is wrong beside the year of an old paper. */
const examNameOf = (exam: { name?: string } | null | undefined) =>
  exam?.name?.replace(/\s*\b20\d{2}\b/, '') || 'Competitive Exam';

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
  const examName = examNameOf(examObj);
  const kinds = paperPdfKinds(pyqPaper);
  const questionCount = (pyqPaper.questions || []).filter((q: any) => q.status === 'published').length;
  const { title, description } = paperText({
    title: pyqPaper.title,
    tier: pyqPaper.tier,
    hasSolutions: questionCount > 0 || kinds.includes('solved'),
    hasPdf: pyqPaper.allow_download !== false && kinds.length > 0,
    hasSolvedPdf: kinds.includes('solved'),
    questionCount,
  });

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

export default async function PYQDetailPermalinkPage({ params, searchParams }: PageProps) {
  const { view } = await searchParams;
  const { slug } = await params;
  const pyqPaper = await getPyqPaperBySlug(slug);
  if (!pyqPaper) notFound();

  // Nothing to open yet: no PDF and no published question
  const rawQuestions = (pyqPaper?.questions || []).filter((q: any) => q.status === 'published');
  const kinds = pyqPaper ? paperPdfKinds(pyqPaper) : [];
  const initialView = pickPaperView(Array.isArray(view) ? view[0] : view, kinds, rawQuestions.length > 0);

  if (pyqPaper.status !== 'published' || !initialView) {
    const paperTitle = pyqPaper.title;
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
          description="This paper is not ready yet. Please look at our other papers for now."
        />
      </>
    );
  }

  const examObj: any = Array.isArray(pyqPaper.exam) ? pyqPaper.exam[0] : pyqPaper.exam;
  const examName = examNameOf(examObj);
  const examSlug = examObj?.slug || 'exam';
  const formattedTier = (pyqPaper.tier || '').replace(/-/g, ' ').toUpperCase();
  const formattedShift = (pyqPaper.shift || '').replace(/-/g, ' ');

  rawQuestions.sort((a: any, b: any) => (a.question_number || 0) - (b.question_number || 0));

  const imageRefs: string[] = [];
  rawQuestions.forEach((q: any) => {
    if (q.question_image) imageRefs.push(q.question_image);
    if (q.explanation_image_path) imageRefs.push(q.explanation_image_path);
    (q.question_options || []).forEach((opt: any) => {
      if (opt.option_image) imageRefs.push(opt.option_image);
    });
  });
  const signedImages = await resolvePyqImageUrls(imageRefs);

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
        if (opt.option_text_hi) optsHiObj[opt.option_key] = opt.option_text_hi;
        if (opt.option_image) {
          optsImgObj[opt.option_key] = signedImages.get(opt.option_image) || opt.option_image;
        }
      });
    }

    const sectionObj: any = Array.isArray(q.section) ? q.section[0] : q.section;
    const topicObj: any = Array.isArray(q.exam_topic) ? q.exam_topic[0] : q.exam_topic;
    const sectionName = sectionObj?.name || 'General Awareness';
    const topicName = topicObj?.name || 'Miscellaneous';

    return {
      exam: examName,
      year: pyqPaper.year,
      tier: pyqPaper.tier || formattedTier,
      date: pyqPaper.exam_date || '',
      shift: pyqPaper.shift || formattedShift,
      subject: sectionName,
      section: sectionName,
      question_number: q.question_number || 1,
      question_text: q.question_text,
      question_text_hi: q.question_text_hi || null,
      options: optsObj,
      options_hi: Object.keys(optsHiObj).length > 0 ? optsHiObj : null,
      option_images: Object.keys(optsImgObj).length > 0 ? optsImgObj : undefined,
      correct_option: q.correct_option || '',
      explanation: q.explanation || '',
      explanation_hi: q.explanation_hi || null,
      topic: topicName,
      difficulty: q.difficulty || null,
      source_page: q.source_page || 1,
      confidence: q.ai_confidence || 1.0,
      question_image: q.question_image ? (signedImages.get(q.question_image) || q.question_image) : null,
      explanation_image: q.explanation_image_path ? (signedImages.get(q.explanation_image_path) || q.explanation_image_path) : null,
    };
  });

  const paperInfo = { examSlug: examObj?.slug, tier: pyqPaper.tier, shift: pyqPaper.shift, title: pyqPaper.title, year: pyqPaper.year };
  const marking = markingLabel(paperInfo);
  const duration = paperDurationMinutes(pyqPaper.duration_minutes, paperInfo);
  const facts = [
    paperSessionLabel({ tier: pyqPaper.tier, shift: pyqPaper.shift }),
    duration ? `${duration} min` : '',
    marking ? `${marking} marking` : '',
  ].filter(Boolean);

  const canonicalPath = `/pyqs/${pyqPaper.slug}`;
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'PYQs', url: '/pyqs' },
    { name: examName, url: `/exams/${examSlug}/pyq` },
    { name: `${pyqPaper.year} ${formattedTier}${formattedShift ? ` (${formattedShift})` : ''}`.trim(), url: canonicalPath },
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemPage',
    name: pyqPaper.title,
    description: `${examName} ${pyqPaper.year} previous year paper.`,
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

      <PyqPaperPage
        paperId={pyqPaper.id}
        slug={pyqPaper.slug}
        title={pyqPaper.title}
        examName={examName}
        theme={examTheme(examObj?.slug).key}
        year={pyqPaper.year}
        facts={facts}
        kinds={kinds}
        hasQuestions={questions.length > 0}
        allowDownload={pyqPaper.allow_download !== false}
        initialView={initialView}
      >
        {questions.length > 0 && (
          <>
            <PyqPaperViewer
              examName={examName}
              year={pyqPaper.year}
              tier={formattedTier}
              date={pyqPaper.exam_date || undefined}
              shift={formattedShift}
              questions={questions}
              paperId={pyqPaper.id}
              pdfs={pyqPaper.allow_download !== false ? kinds : []}
              totalMarks={paperTotalMarks(questions.length, paperInfo)}
              durationMinutes={duration}
            />

            <PyqAnswerKey
              title={pyqPaper.title}
              examName={examName}
              questions={toAttemptQuestions(rawQuestions)}
              official={Boolean(pyqPaper.has_answer_key)}
              attemptHref={`/pyqs/${pyqPaper.slug}/attempt`}
            />
          </>
        )}
      </PyqPaperPage>
    </>
  );
}
