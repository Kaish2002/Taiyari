import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import { constructMetadata, SITE_URL, JsonLdScript } from '@/lib/seo';
import { ExamGuideRecord } from '@/lib/exam-guides/types';
import { PublicExamGuideClient } from '@/components/exam-guide/PublicExamGuideClient';

// Cached whole and refreshed at most every 5 minutes. The client below reads no cookies, which keeps it that way.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function getPublishedGuide(slug: string): Promise<ExamGuideRecord | null> {
  const normalizedSlug = slug.toLowerCase().trim();

  // 1. Check exact guide slug match with published status
  let { data: guide, error } = await supabase
    .from('exam_guides')
    .select('*')
    .eq('slug', normalizedSlug)
    .eq('status', 'published')
    .maybeSingle();

  // An error must not be cached as a missing guide
  if (error) throw error;

  // 2. Check exam_slug match with current published version
  if (!guide) {
    const { data: currentGuide, error: currentError } = await supabase
      .from('exam_guides')
      .select('*')
      .eq('exam_slug', normalizedSlug)
      .eq('status', 'published')
      .eq('is_current_published', true)
      .maybeSingle();

    if (currentError) throw currentError;
    guide = currentGuide;
  }

  // 3. Fallback to latest published version for that exam_slug
  if (!guide) {
    const { data: latestPublished, error: latestError } = await supabase
      .from('exam_guides')
      .select('*')
      .eq('exam_slug', normalizedSlug)
      .eq('status', 'published')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (latestError) throw latestError;
    guide = latestPublished;
  }

  return guide as ExamGuideRecord | null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const guide = await getPublishedGuide(resolvedParams.slug);

  if (!guide) {
    return {
      title: 'Exam Guide Not Found | TaiyariBook',
      robots: { index: false, follow: false },
    };
  }

  const meta = guide.guide_data.metadata;
  const pageTitle = `${guide.title} — Complete Exam Intelligence Guide`;
  const pageDesc =
    meta?.shortDescription ||
    `Download official syllabus, exam pattern, PYQ trends, cutoff analysis and 90-day roadmap for ${guide.title} on TaiyariBook.`;

  const canonicalPath = `/exam-guides/${guide.is_current_published ? guide.exam_slug : resolvedParams.slug}`;

  return constructMetadata({
    title: pageTitle,
    description: pageDesc,
    canonicalPath,
    type: 'article',
    publishedTime: guide.published_at || guide.created_at,
    modifiedTime: guide.updated_at,
    keywords: [
      guide.exam_slug,
      `${guide.exam_slug} exam guide`,
      `${guide.exam_slug} syllabus`,
      `${guide.exam_slug} pattern`,
      `${guide.exam_slug} cutoffs`,
      'exam intelligence',
      'taiyaribook',
    ],
  });
}

export default async function PublicExamGuidePage({ params }: PageProps) {
  const resolvedParams = await params;
  const guide = await getPublishedGuide(resolvedParams.slug);

  if (!guide) {
    notFound();
  }

  // Schema.org JSON-LD Structured Data
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'DigitalDocument',
    name: guide.title,
    headline: `${guide.title} — Exam Intelligence Guide`,
    description: guide.guide_data.metadata.shortDescription,
    url: `${SITE_URL}/exam-guides/${resolvedParams.slug}`,
    publisher: {
      '@type': 'Organization',
      name: 'TaiyariBook',
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
      },
    },
    datePublished: guide.published_at || guide.created_at,
    dateModified: guide.updated_at,
    inLanguage: 'en-IN',
    isAccessibleForFree: true,
  };

  return (
    <>
      <JsonLdScript data={jsonLd as unknown as Record<string, unknown>} />
      <PublicExamGuideClient guide={guide} />
    </>
  );
}
