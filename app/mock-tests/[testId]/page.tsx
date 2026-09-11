import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { MockTestOverviewClient } from '@/components/mock-tests/MockTestOverviewClient';
import { constructMetadata, getBreadcrumbJsonLd, getQuizJsonLd, JsonLdScript } from '@/lib/seo';

interface Props {
  params: Promise<{ testId: string }>;
}

async function getMockTest(testId: string) {
  const supabase = await createClient();
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(testId);
  let query = supabase.from('mock_tests').select('*, exam:exams(*)');
  if (isUUID) {
    query = query.eq('id', testId);
  } else {
    query = query.eq('slug', testId);
  }
  const { data } = await query.maybeSingle();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { testId } = await params;
  const test = await getMockTest(testId);

  if (!test) {
    return constructMetadata({
      title: 'Mock Test Not Found — TaiyariBook',
      description: 'The requested mock test was not found on TaiyariBook.',
      canonicalPath: `/mock-tests/${testId}`,
      noIndex: true,
    });
  }

  const canonicalPath = `/mock-tests/${test.slug || test.id}`;
  const title = `${test.title} — Online CBT Mock Test (${test.duration_minutes} Mins, ${test.total_marks} Marks)`;
  const description =
    test.description ||
    `Attempt ${test.title} for ${test.exam?.name || 'competitive exams'}. Duration: ${test.duration_minutes} mins, Marks: ${test.total_marks}. Includes negative marking and instant scorecard.`;

  return constructMetadata({
    title,
    description,
    canonicalPath,
    keywords: [
      test.title,
      test.exam?.name || 'Mock Test',
      'Online CBT Exam',
      'Mock Test with Scorecard',
      'Free Practice Exam India',
    ],
  });
}

export default async function MockTestOverviewPage({ params }: Props) {
  const { testId } = await params;
  const test = await getMockTest(testId);

  if (!test) {
    notFound();
  }

  const canonicalPath = `/mock-tests/${test.slug || test.id}`;
  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Mock Tests', url: '/mock-tests' },
    { name: test.title, url: canonicalPath },
  ]);

  const quizJsonLd = getQuizJsonLd({
    name: test.title,
    description: test.description || `Online mock test with ${test.total_marks} marks and ${test.duration_minutes} minutes duration.`,
    educationalLevel: test.exam?.name || 'Competitive Exams',
    url: canonicalPath,
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {quizJsonLd && <JsonLdScript data={quizJsonLd} />}
      <MockTestOverviewClient testId={testId} initialTest={test} />
    </>
  );
}
