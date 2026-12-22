import type { Metadata } from 'next';
import { cache } from 'react';
import { getPyqServerSupabase } from '@/lib/supabase/pyqServerClient';
import { isLaunchedExam } from '@/lib/exams/launchedExams';
import type { LibraryExam, LibraryPaper } from '@/lib/pyq/library';
import { paperPdfKinds } from '@/lib/pyq/paperPdfs';
import { resolveMarkingScheme } from '@/lib/pyq/marking';
import { PyqLibraryClient } from '@/components/pyq/PyqLibraryClient';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

const loadLibrary = cache(async (): Promise<{ papers: LibraryPaper[]; exams: LibraryExam[] }> => {
  // The server's own rights: visitors may read single columns of `questions`, which is not
  // enough to count its rows, so the filters below decide what is public.
  const supabase = getPyqServerSupabase();

  const [papersRes, examsRes] = await Promise.all([
    supabase
      .from('pyq_papers')
      .select(
        `id, title, slug, year, tier, shift, exam_date, total_questions, duration_minutes,
         has_answer_key, pdf_storage_path, question_pdf_path, allow_download, download_count, created_at, is_archived,
         exam:exams(id, name, slug, short_code, category_id, category:exam_categories(name, slug)),
         questions(count)`
      )
      .eq('status', 'published')
      .eq('questions.status', 'published')
      .order('year', { ascending: false })
      .limit(500),
    supabase
      .from('exams')
      .select('id, name, slug, short_code, category_id, category:exam_categories(name, slug)')
      .eq('active', true),
  ]);

  if (papersRes.error || examsRes.error) {
    // An error page is honest; an empty library would look as if there were no papers
    console.error('[pyqs] library could not be loaded:', papersRes.error || examsRes.error);
    throw new Error('The PYQ library could not be loaded.');
  }

  const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);

  const exams: LibraryExam[] = ((examsRes.data ?? []) as any[])
    .map((e) => ({ ...e, category: one(e.category) }))
    .filter((e) => isLaunchedExam(e));

  const papers: LibraryPaper[] = ((papersRes.data ?? []) as any[])
    .filter((p) => !p.is_archived)
    .map((p) => {
      const exam = one(p.exam) as any;
      if (!exam) return null;
      const countRow = one(p.questions) as { count?: number } | null;
      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        year: p.year,
        tier: p.tier ?? null,
        shift: p.shift ?? null,
        exam_date: p.exam_date ?? null,
        total_questions: p.total_questions ?? null,
        duration_minutes:
          p.duration_minutes ||
          resolveMarkingScheme({ examSlug: exam.slug, tier: p.tier, shift: p.shift, title: p.title })?.durationMinutes ||
          null,
        has_answer_key: Boolean(p.has_answer_key),
        pdfs: paperPdfKinds(p),
        allow_download: p.allow_download !== false,
        question_count: countRow?.count ?? 0,
        download_count: p.download_count ?? 0,
        created_at: p.created_at ?? null,
        exam: { ...exam, category: one(exam.category) },
      } satisfies LibraryPaper;
    })
    .filter((p): p is LibraryPaper => p !== null && isLaunchedExam(p.exam));

  return { papers, exams };
});

export async function generateMetadata(): Promise<Metadata> {
  const { papers } = await loadLibrary();
  return constructMetadata({
    title: 'Previous Year Question Papers (PYQs) with Answer Keys — SSC, UPSC, NEET',
    description:
      'Year-wise previous year question papers for SSC, UPSC and NEET. View online, download the PDF, check the official answer key or attempt the paper live with a timer.',
    canonicalPath: '/pyqs',
    // Keep the page out of the index until it lists real papers.
    noIndex: papers.length === 0,
    keywords: [
      'Previous Year Question Papers',
      'PYQ with answer key',
      'SSC CGL previous year paper',
      'UPSC Prelims question paper',
      'NEET UG previous year paper',
    ],
  });
}

export default async function PYQLibraryPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const initialQuery = (Array.isArray(q) ? q[0] : q)?.slice(0, 80) ?? '';
  const { papers, exams } = await loadLibrary();
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Previous Year Question Papers', url: '/pyqs' },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <PyqLibraryClient papers={papers} exams={exams} initialQuery={initialQuery} />
    </>
  );
}
