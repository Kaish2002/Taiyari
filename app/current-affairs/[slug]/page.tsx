import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { CurrentAffairsDetailClient } from '@/components/current-affairs/CurrentAffairsDetailClient';
import { constructMetadata, getBreadcrumbJsonLd, getArticleJsonLd, JsonLdScript } from '@/lib/seo';

interface Props {
  params: Promise<{ slug: string }>;
}

async function getArticle(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from('current_affairs')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);

  if (!article) {
    return constructMetadata({
      title: 'Article Not Found — TaiyariBook',
      description: 'The requested current affairs article was not found on TaiyariBook.',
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

  if (!article) {
    notFound();
  }

  const breadcrumbJsonLd = getBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Current Affairs', url: '/current-affairs' },
    { name: article?.title || 'Article Analysis', url: `/current-affairs/${slug}` },
  ]);

  const articleJsonLd = article
    ? getArticleJsonLd({
        headline: article.title,
        description: article.summary || article.content.slice(0, 160),
        imageUrl: article.thumbnail_url,
        datePublished: article.published_date || article.created_at,
        dateModified: article.updated_at || article.published_date || article.created_at,
        authorName: 'Taiyari Editorial Board',
        publisherName: 'Taiyari',
        url: `/current-affairs/${slug}`,
      })
    : null;

  return (
    <>
      <JsonLdScript data={breadcrumbJsonLd} />
      {articleJsonLd && <JsonLdScript data={articleJsonLd} />}
      <CurrentAffairsDetailClient slug={slug} initialItem={article} />
    </>
  );
}
