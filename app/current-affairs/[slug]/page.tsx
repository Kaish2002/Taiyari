import type { Metadata } from 'next';
import { supabase } from '@/lib/supabase/client';
import { CurrentAffairsDetailClient } from '@/components/current-affairs/CurrentAffairsDetailClient';
import { SectionComingSoon } from '@/components/ui/SectionComingSoon';
import { constructMetadata, getBreadcrumbJsonLd, getArticleJsonLd, JsonLdScript } from '@/lib/seo';

// Cached whole and refreshed at most every 5 minutes. The client below reads no cookies, which keeps it that way.
export const revalidate = 300;
export async function generateStaticParams() {
  return [];
}

interface Props {
  params: Promise<{ slug: string }>;
}

async function getArticle(slug: string) {
  const { data, error } = await supabase
    .from('current_affairs')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  // An error must not be cached as a missing article
  if (error) throw error;
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    return constructMetadata({
      title: 'Current Affairs Article — TaiyariBook',
      description: 'The requested current affairs article is currently being prepared.',
      canonicalPath: `/current-affairs/${slug}`,
      noIndex: true,
    });
  }

  const title = `${article.title} — Current Affairs Analysis`;
  const description =
    article.summary ||
    article.importance ||
    `Complete exam-focused breakdown of ${article.title} with static linkages, key takeaways, and practice quiz.`;

  return constructMetadata({
    title,
    description,
    canonicalPath: `/current-affairs/${slug}`,
    ogImage: article.thumbnail_url || undefined,
    ogType: 'article',
    keywords: [
      article.category,
      ...(article.exam_tags || []),
      'Current Affairs Analysis',
      'Daily GK Updates',
      'Exam Current Affairs',
    ],
  });
}

export default async function CurrentAffairsDetailPage({ params }: Props) {
  const { slug } = await params;
  const article = await getArticle(slug);

  // If article is not published or draft, render clean Coming Soon
  if (!article || article.status !== 'published') {
    const title = article?.title || `Current Affairs Article (${slug.replace(/-/g, ' ')})`;
    const breadcrumbJsonLd = getBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Current Affairs', url: '/current-affairs' },
    ]);

    return (
      <>
        <JsonLdScript data={breadcrumbJsonLd} />
        <SectionComingSoon
          title={title}
          subtitle="High-quality exam content is being prepared. Stay tuned."
          description="This editorial article is currently undergoing fact-checking and static syllabus linkage compilation."
        />
      </>
    );
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Current Affairs', url: '/current-affairs' },
    { name: article.title, url: `/current-affairs/${slug}` },
  ]);

  const articleJsonLd = getArticleJsonLd({
    headline: article.title,
    description: article.summary || article.importance || article.title,
    datePublished: article.published_date || article.created_at,
    dateModified: article.updated_at || article.created_at,
    url: `/current-affairs/${slug}`,
    imageUrl: article.thumbnail_url || undefined,
  });

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      <JsonLdScript data={articleJsonLd} />
      <CurrentAffairsDetailClient slug={slug} initialItem={article} />
    </>
  );
}
