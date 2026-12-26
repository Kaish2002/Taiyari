import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { constructMetadata, getArticleJsonLd, getBreadcrumbJsonLd, getFAQJsonLd, JsonLdScript, SITE_NAME, SITE_URL } from '@/lib/seo';
import { getSyllabusGuide, SYLLABUS_GUIDES, syllabusPath } from '@/lib/syllabus';
import { pick, type Lang } from '@/lib/syllabus/types';
import { SyllabusGuidePage } from './SyllabusGuidePage';

/** The English and Hindi pages of a guide share everything but the language. */
export interface SyllabusRouteProps {
  params: Promise<{ slug: string }>;
}

export const syllabusParams = () => SYLLABUS_GUIDES.map(({ slug }) => ({ slug }));

export async function syllabusMetadata({ params }: SyllabusRouteProps, lang: Lang): Promise<Metadata> {
  const guide = getSyllabusGuide((await params).slug);
  if (!guide) return { title: 'Syllabus not found', robots: { index: false, follow: false } };

  const path = syllabusPath(guide.slug, lang);
  const meta = constructMetadata({ title: pick(guide.seoTitle, lang), description: pick(guide.description, lang), canonicalPath: path, type: 'article', modifiedTime: guide.updated });
  const english = `${SITE_URL}${syllabusPath(guide.slug, 'en')}`;
  return {
    ...meta,
    alternates: { ...meta.alternates, languages: { 'en-IN': english, 'hi-IN': `${SITE_URL}${syllabusPath(guide.slug, 'hi')}`, 'x-default': english } },
    openGraph: { ...meta.openGraph, locale: lang === 'hi' ? 'hi_IN' : 'en_IN' },
  };
}

export async function SyllabusRoute({ params, lang }: SyllabusRouteProps & { lang: Lang }) {
  const guide = getSyllabusGuide((await params).slug);
  if (!guide) notFound();

  const path = syllabusPath(guide.slug, lang);
  const article = getArticleJsonLd({ headline: pick(guide.heading, lang), description: pick(guide.description, lang), url: path, datePublished: guide.updated, dateModified: guide.updated, authorName: SITE_NAME });

  return (
    <>
      <JsonLdScript
        data={[
          { ...article, '@type': 'Article', inLanguage: lang === 'hi' ? 'hi-IN' : 'en-IN' },
          getBreadcrumbJsonLd([{ name: 'Home', url: '/' }, { name: pick(['Syllabus', 'सिलेबस'], lang), url: '/syllabus' }, { name: pick(guide.exam, lang), url: path }]),
          getFAQJsonLd(guide.faqs.map((f) => ({ question: pick(f.q, lang), answer: pick(f.a, lang) }))),
        ]}
      />
      <SyllabusGuidePage guide={guide} lang={lang} />
    </>
  );
}
