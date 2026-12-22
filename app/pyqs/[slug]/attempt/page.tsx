import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPyqPaperBySlug, resolvePyqImageUrls } from '@/lib/pyq/paperData';
import { applyImageUrls, attemptImagePaths, toAttemptQuestions } from '@/lib/pyq/attempt';
import { paperDurationMinutes, resolveMarkingScheme } from '@/lib/pyq/marking';
import { PyqLiveAttempt } from '@/components/pyq/PyqLiveAttempt';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata } from '@/lib/seo';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const paper = await getPyqPaperBySlug(slug);
  return constructMetadata({
    title: paper ? `Attempt ${paper.title} live — TaiyariBook` : 'Attempt PYQ live — TaiyariBook',
    description: 'Attempt this previous year paper with a timer, then check your score, the answer key and explanations.',
    canonicalPath: `/pyqs/${slug}/attempt`,
    // The paper page is the canonical, indexable copy.
    noIndex: true,
  });
}

export default async function PyqAttemptPage({ params }: PageProps) {
  const { slug } = await params;
  const paper = await getPyqPaperBySlug(slug);
  if (!paper || paper.status !== 'published') notFound();

  const exam: any = Array.isArray(paper.exam) ? paper.exam[0] : paper.exam;
  const scheme = resolveMarkingScheme({ examSlug: exam?.slug, tier: paper.tier, shift: paper.shift, title: paper.title });
  const parsed = toAttemptQuestions(paper.questions as any[], scheme).filter((q) => q.options.length > 0);
  const questions = applyImageUrls(parsed, await resolvePyqImageUrls(attemptImagePaths(parsed)));

  if (questions.length === 0) {
    return (
      <SectionComingSoon
        title={paper.title}
        subtitle="The live attempt for this paper opens once its questions are verified."
        backUrl="/pyqs"
        backText="Back to all papers"
      />
    );
  }

  return (
    <PyqLiveAttempt
      title={paper.title}
      examSlug={exam?.slug ?? null}
      examName={exam?.name ?? 'Previous year paper'}
      paperSlug={paper.slug}
      durationMinutes={paperDurationMinutes(paper.duration_minutes, { examSlug: exam?.slug, tier: paper.tier, shift: paper.shift, title: paper.title, year: paper.year })}
      schemeLabel={scheme?.label ?? null}
      questions={questions}
    />
  );
}
