import type { Metadata } from 'next';
import { supabase } from '@/lib/supabase/client';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';
import {
  PracticeSetPlayerClient,
  PlayerQuestion,
} from '@/components/practice-sets/PracticeSetPlayerClient';
import { PublicPracticeSetItem } from '@/components/practice-sets/PracticeSetsCatalogClient';

// Cached whole and refreshed at most every 5 minutes. The client below reads no cookies, which keeps it that way.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ setId: string }>;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function getPublishedPracticeSet(setIdOrSlug: string) {
  const isUuid = UUID_REGEX.test(setIdOrSlug);

  let query = supabase
    .from('practice_sets')
    .select(
      `
      id,
      title,
      slug,
      description,
      exam_id,
      section_id,
      exam_topic_id,
      difficulty,
      set_number,
      total_questions,
      duration_minutes,
      marks_per_question,
      negative_marks,
      total_marks,
      status,
      published_at,
      created_at,
      exam:exams(id, name, slug),
      section:exam_sections(id, name, slug, stage:exam_stages(id, name)),
      exam_topic:exam_topics(id, name, slug),
      practice_set_questions(
        id,
        question_order,
        marks,
        negative_marks,
        question:questions(
          id,
          question_number,
          question_text,
          question_text_hi,
          question_image,
          difficulty,
          year,
          shift,
          marks,
          negative_marks,
          is_pyq,
          status,
          exam_id,
          section_id,
          exam_topic_id,
          subject_id,
          topic_id,
          section:exam_sections(id, name),
          exam_topic:exam_topics(id, name),
          options:question_options(id, option_key, option_text, option_text_hi, option_image)
        )
      )
    `
    )
    .eq('status', 'published');

  query = isUuid ? query.eq('id', setIdOrSlug) : query.eq('slug', setIdOrSlug);
  const { data, error } = await query.maybeSingle();
  // An error must not be cached as a missing set
  if (error) throw error;
  if (!data) return null;

  const one = <T,>(v: T | T[] | null | undefined): T | null =>
    Array.isArray(v) ? (v[0] ?? null) : (v ?? null);

  const rowData = data as unknown as Record<string, unknown>;
  const rawItems = Array.isArray(rowData.practice_set_questions)
    ? (rowData.practice_set_questions as Array<{ question_order?: number; question?: unknown }>)
    : [];

  rawItems.sort((a, b) => (a.question_order || 0) - (b.question_order || 0));

  const questions: PlayerQuestion[] = rawItems
    .map((item) => one(item.question) as (PlayerQuestion & { status?: string }) | null)
    .filter((q): q is PlayerQuestion & { status?: string } => Boolean(q && q.status === 'published'))
    .map((q) => ({
      ...q,
      section: one(q.section as { id: string; name: string } | { id: string; name: string }[] | null),
      exam_topic: one(q.exam_topic as { id: string; name: string } | { id: string; name: string }[] | null),
      options: [...(q.options || [])].sort((a, b) =>
        (a.option_key || '').localeCompare(b.option_key || '')
      ),
    }));

  const normalizedSet: PublicPracticeSetItem = {
    ...(rowData as unknown as PublicPracticeSetItem),
    exam: one(rowData.exam as PublicPracticeSetItem['exam']),
    section: one(rowData.section as PublicPracticeSetItem['section']),
    exam_topic: one(rowData.exam_topic as PublicPracticeSetItem['exam_topic']),
  };

  return {
    practiceSet: normalizedSet,
    questions,
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { setId } = await params;
  const loaded = await getPublishedPracticeSet(setId);

  if (!loaded) {
    return constructMetadata({
      title: 'Practice Set — TaiyariBook',
      description: 'Interactive subject & topic practice set with verified explanations.',
      canonicalPath: `/practice-sets/${setId}`,
      noIndex: true,
    });
  }

  const { practiceSet, questions } = loaded;
  return constructMetadata({
    title: `${practiceSet.title} — Practice Set (${questions.length} Questions)`,
    description:
      practiceSet.description ||
      `Solve ${practiceSet.title} with instant answer verification and detailed solutions.`,
    canonicalPath: `/practice-sets/${practiceSet.slug || practiceSet.id}`,
    keywords: [
      practiceSet.title,
      practiceSet.exam?.name || 'Exam Practice Set',
      practiceSet.section?.name || 'Topic Practice',
    ],
  });
}

export default async function PracticeSetDetailPage({ params }: Props) {
  const { setId } = await params;
  const loaded = await getPublishedPracticeSet(setId);

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Practice Sets', url: '/practice-sets' },
    { name: loaded?.practiceSet.title || 'Practice Set', url: `/practice-sets/${setId}` },
  ]);

  if (!loaded || loaded.questions.length === 0) {
    return (
      <>
        <JsonLdScript data={breadcrumbJsonLd} />
        <SectionComingSoon
          title={loaded?.practiceSet.title || 'Practice Set Being Prepared'}
          subtitle="High-quality exam questions for this practice set are being finalized."
          description="Check back soon or browse currently live practice sets across UPSC, SSC, and NEET."
          backUrl="/practice-sets"
          backText="Browse Live Practice Sets"
        />
      </>
    );
  }

  const quizJsonLd = getQuizJsonLd({
    name: loaded.practiceSet.title,
    description:
      loaded.practiceSet.description || `Curated practice set for ${loaded.practiceSet.exam?.name || 'competitive exams'}.`,
    educationalLevel: loaded.practiceSet.exam?.name || 'Competitive Exam',
    url: `/practice-sets/${loaded.practiceSet.slug || loaded.practiceSet.id}`,
    questionsCount: loaded.questions.length,
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={quizJsonLd} />
      <PracticeSetPlayerClient
        practiceSet={loaded.practiceSet}
        questions={loaded.questions}
      />
    </>
  );
}
