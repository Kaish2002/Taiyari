import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getArchiveQuestions, getArchiveYears, getExamBySlug, ARCHIVE_PAGE_SIZE } from '@/lib/pyq/archive';
import { supabase } from '@/lib/supabase/client';
import { ExamPYQClient } from '@/components/exam/ExamPYQClient';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';
import { archiveText } from '@/lib/pageTitles';

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[]; section?: string | string[] }>;
}

/** The page number in the link; anything that is not a page number counts as page 1. */
function readPage(value: string | string[] | undefined): number {
  return typeof value === 'string' && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

async function getArchive(examId: string, page: number, sectionSlug: string) {
  const [papersRes, sectionsRes] = await Promise.all([
    supabase
      .from('pyq_papers')
      .select('id, exam_id, title, slug, year, shift, tier, exam_date, pdf_storage_path, total_questions, duration_minutes, has_answer_key, download_count, created_at')
      .eq('exam_id', examId)
      .eq('status', 'published')
      .eq('is_archived', false)
      .order('year', { ascending: false })
      .order('created_at', { ascending: false }),
    supabase
      .from('exam_sections')
      .select('id, name, slug')
      .eq('exam_id', examId)
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('name', { ascending: true }),
  ]);

  const papers = papersRes.data || [];
  const subjects = sectionsRes.data || [];
  const section = subjects.find((s) => s.slug === sectionSlug);
  const [{ questions, total }, years] = await Promise.all([
    getArchiveQuestions(examId, page, section?.id),
    getArchiveYears(examId, papers.map((p) => p.year)),
  ]);

  return { papers, subjects, section, questions, total, years };
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const page = readPage(search.page);
  const exam = await getExamBySlug(slug);

  if (!exam) {
    return constructMetadata({
      title: 'Previous Year Question Papers — TaiyariBook',
      description: 'Official previous year question papers in PDF format with answer keys.',
      canonicalPath: `/exams/${slug}/pyq`,
      noIndex: true,
    });
  }

  const { data: papers } = await supabase
    .from('pyq_papers')
    .select('year')
    .eq('exam_id', exam.id)
    .eq('status', 'published')
    .eq('is_archived', false);
  const text = archiveText(exam.name, (papers || []).map((p) => p.year));
  const title = `${text.title}${page > 1 ? ` (Page ${page})` : ''}`;

  return constructMetadata({
    title,
    description: text.description,
    canonicalPath: `/exams/${slug}/pyq`,
    keywords: [
      `${exam.name} PYQ PDF`,
      `${exam.name} Previous Year Papers`,
      `${exam.name} Question Papers with Solutions`,
      `${exam.name} Shift Wise Solved Papers`,
      `${exam.name} Official Answer Key`,
    ],
  });
}

export default async function ExamPYQArchivePage({ params, searchParams }: Props) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const exam = await getExamBySlug(slug);

  if (!exam) {
    notFound();
  }

  const page = readPage(search.page);
  const { papers, subjects, section, questions, total, years } = await getArchive(
    exam.id,
    page,
    typeof search.section === 'string' ? search.section : ''
  );

  // Past the last page
  if (page > 1 && questions.length === 0) {
    notFound();
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: exam.name, url: `/exams/${slug}` },
    { name: 'Previous Year Papers', url: `/exams/${slug}/pyq` },
  ]);

  if (papers.length === 0 && total === 0 && !section) {
    return (
      <>
        <JsonLdScript data={breadcrumbJsonLd} />
        <SectionComingSoon
          title={`${exam.name} Previous Year Papers`}
          subtitle="High-quality exam content is being prepared. Stay tuned."
          description={`Verified shift papers, step-by-step solutions, and answer keys for ${exam.name} are currently being curated by our subject specialists.`}
        />
      </>
    );
  }

  const quizJsonLd = total > 0
    ? getQuizJsonLd({
        name: `${exam.name} Previous Year Questions Bank`,
        description: `Official shift previous year questions for ${exam.name} with step-by-step solutions.`,
        educationalLevel: exam.name,
        url: `/exams/${slug}/pyq`,
        questionsCount: total,
      })
    : null;

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {quizJsonLd && <JsonLdScript data={quizJsonLd} />}
      <ExamPYQClient
        exam={exam}
        papers={papers}
        questions={questions}
        years={years}
        subjects={subjects}
        paging={{ page, pageSize: ARCHIVE_PAGE_SIZE, total, section: section?.slug }}
      />
    </>
  );
}
