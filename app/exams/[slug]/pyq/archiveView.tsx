import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ARCHIVE_PAGE_SIZE, type Archive } from '@/lib/pyq/archive';
import { ExamPYQClient } from '@/components/exam/ExamPYQClient';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';
import { archiveText, yearText } from '@/lib/pageTitles';
import { paperPdfKinds } from '@/lib/pyq/paperPdfs';

export type ArchiveSearch = Promise<{ page?: string | string[]; section?: string | string[] }>;

/** The page and section in the link; anything that is not a page number counts as page 1. */
export async function readArchiveSearch(searchParams: ArchiveSearch): Promise<{ page: number; section: string }> {
  const { page, section } = await searchParams;
  return {
    page: typeof page === 'string' && /^[1-9]\d{0,5}$/.test(page) ? Number(page) : 1,
    section: typeof section === 'string' && /^[\w-]{1,80}$/.test(section) ? section : '',
  };
}

/** The year in the address; a 404 when it is not one. */
export function readYear(value: string): number {
  if (!/^[1-9]\d{3}$/.test(value)) notFound();
  return Number(value);
}

// Some exam names already carry a year ("NEET UG 2026")
const withoutYear = (name: string) => name.replace(/\s*\b20\d{2}\b/, '');

interface Props {
  archive: Archive | null;
  slug: string;
  page: number;
  /** Set on the pages of a single year. */
  year?: number;
}

export function archiveMetadata({ archive, slug, page, year }: Props): Metadata {
  const canonicalPath = `/exams/${slug}/pyq${year ? `/${year}` : ''}`;
  if (!archive) {
    return constructMetadata({
      title: 'Previous Year Question Papers — TaiyariBook',
      description: 'Official previous year question papers in PDF format with answer keys.',
      canonicalPath,
      noIndex: true,
    });
  }

  const { exam, papers, total } = archive;
  const pageSuffix = page > 1 ? ` (Page ${page})` : '';

  if (year) {
    const examName = withoutYear(exam.name);
    const { title, description } = yearText(
      exam.name,
      year,
      papers.length,
      papers.some((p) => p.allow_download !== false && paperPdfKinds(p).length > 0)
    );
    return constructMetadata({
      title: `${title}${pageSuffix}`,
      description,
      canonicalPath,
      noIndex: papers.length === 0 && total === 0,
      keywords: [
        `${examName} ${year} Question Paper PDF`,
        `${examName} ${year} Solved Shift Questions`,
        `${examName} ${year} Answer Key`,
        `${examName} ${year} PYQ with Explanation`,
      ],
    });
  }

  const text = archiveText(exam.name, papers.map((p) => p.year));
  return constructMetadata({
    title: `${text.title}${pageSuffix}`,
    description: text.description,
    canonicalPath,
    keywords: [
      `${exam.name} PYQ PDF`,
      `${exam.name} Previous Year Papers`,
      `${exam.name} Question Papers with Solutions`,
      `${exam.name} Shift Wise Solved Papers`,
      `${exam.name} Official Answer Key`,
    ],
  });
}

export function ArchiveView({ archive, slug, page, year }: Props) {
  // No such exam, or past the last page
  if (!archive || (page > 1 && archive.questions.length === 0)) {
    notFound();
  }

  const { exam, papers, subjects, section, questions, total, years } = archive;
  const url = `/exams/${slug}/pyq${year ? `/${year}` : ''}`;

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Exams', url: '/exams' },
    { name: exam.name, url: `/exams/${slug}` },
    { name: 'Previous Year Papers', url: `/exams/${slug}/pyq` },
    ...(year ? [{ name: `${year} Solved PYQs`, url }] : []),
  ]);

  if (!year && papers.length === 0 && total === 0 && !section) {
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
        name: year
          ? `${withoutYear(exam.name)} ${year} Solved Previous Year Questions`
          : `${exam.name} Previous Year Questions Bank`,
        description: year
          ? `Official shift questions for ${withoutYear(exam.name)} ${year} with verified step-by-step solutions.`
          : `Official shift previous year questions for ${exam.name} with step-by-step solutions.`,
        educationalLevel: exam.name,
        url,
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
        currentYear={year}
        paging={{ page, pageSize: ARCHIVE_PAGE_SIZE, total, section: section?.slug }}
      />
    </>
  );
}
