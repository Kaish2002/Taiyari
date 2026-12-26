import type { Metadata } from 'next';
import { supabase } from '@/lib/supabase/client';
import { MockTestOverviewClient } from '@/components/mock-tests/MockTestOverviewClient';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, JsonLdScript } from '@/lib/seo';

// Cached whole and refreshed at most every 5 minutes. The client below reads no cookies, which keeps it that way.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ testId: string }>;
}

async function getMockTest(testId: string) {
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(testId);
  let query = supabase.from('mock_tests').select('*, exam:exams(*)');
  if (isUUID) {
    query = query.eq('id', testId);
  } else {
    query = query.eq('slug', testId);
  }
  const { data, error } = await query.maybeSingle();
  // An error must not be cached as a missing test
  if (error) throw error;
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { testId } = await params;
  const test = await getMockTest(testId);

  if (!test) {
    return constructMetadata({
      title: 'Mock Test — TaiyariBook',
      description: 'The requested mock test is currently being prepared.',
      canonicalPath: `/mock-tests/${testId}`,
      noIndex: true,
    });
  }

  const canonicalPath = `/mock-tests/${test.slug || test.id}`;
  const title = `${test.title} — Online CBT Mock Test (${test.duration_minutes || 60} Mins)`;
  const description =
    test.description ||
    `Attempt ${test.title} for ${test.exam?.name || 'competitive exams'}. Real examination pattern CBT simulation.`;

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

  // If test is unpublished or draft, render clean Coming Soon
  if (!test || test.status !== 'published') {
    const title = test?.title || `Mock Test (${testId})`;
    const breadcrumbJsonLd = getBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Practice', url: '/mock-tests' },
      { name: 'Mock Tests Series', url: '/mock-tests' },
    ]);

    return (
      <>
        <JsonLdScript data={breadcrumbJsonLd} />
        <SectionComingSoon
          title={title}
          subtitle="High-quality exam content is being prepared. Stay tuned."
          description="This CBT mock test simulation is currently undergoing sectional question bank curation and timing verification."
        />
      </>
    );
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Practice', url: '/mock-tests' },
    { name: test.title, url: `/mock-tests/${test.slug || test.id}` },
  ]);

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <MockTestOverviewClient testId={testId} initialTest={test} />
    </>
  );
}
