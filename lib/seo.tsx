import React from 'react';
import type { Metadata } from 'next';
import { MAX_TITLE } from '@/lib/pageTitles';

export const CANONICAL_DOMAIN = 'https://www.taiyaribook.com';
export const SITE_URL = CANONICAL_DOMAIN;
export const SITE_NAME = 'TaiyariBook';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

/**
 * Returns a strictly formatted canonical URL on the canonical production domain.
 * Removes trailing slashes (except root) and query/hash fragments.
 */
export function sanitizeCanonicalUrl(path?: string): string {
  if (!path || path === '/') return SITE_URL;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    try {
      const parsed = new URL(path);
      const cleanPath = parsed.pathname;
      const normalized = cleanPath.replace(/\/+$/, '');
      return `${SITE_URL}${normalized || '/'}`;
    } catch {
      return path;
    }
  }
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const noQuery = cleanPath.split('?')[0].split('#')[0];
  const normalized = noQuery.replace(/\/+$/, '');
  return `${SITE_URL}${normalized || '/'}`;
}

/** Drops a brand suffix a page typed itself, so the layout template doesn't add a second one. */
function stripBrand(title: string): string {
  return title.replace(/\s*[|—–-]\s*Taiyari ?Book\s*$/i, '');
}

/** Cuts at a word boundary, so search results don't chop the description mid-word. */
function clampDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).replace(/[\s,;:.—-]+\S*$/, '')}…`;
}

export interface SEOProps {
  title: string;
  description: string;
  path?: string;
}

export const defaultMetadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Taiyari Book — Competitive Exam Prep Platform for UPSC, SSC, CUET & NEET',
    template: '%s | Taiyari Book',
  },
  description:
    "Democratizing India's competitive exam prep with verified CBT mock tests, previous year papers, current affairs, and adaptive practice feeds.",
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    siteName: SITE_NAME,
    title: 'Taiyari Book — Competitive Exam Prep Platform',
    description:
      'Free exam preparation for Indian government and entrance exams: verified shift-wise PYQs, CBT mock tests, live government form tracker with dates and fees, results and cut-offs.',
  },
};

export function generatePageMetadata({ title, description, path }: SEOProps): Metadata {
  const url = path ? `${SITE_URL}${path}` : undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      url,
    },
  };
}

/**
 * Options accepted by constructMetadata. All fields optional except title/description,
 * which fall back to the site defaults so every page can call this safely.
 */
export interface ConstructMetadataOptions {
  title?: string;
  description?: string;
  path?: string;
  canonicalPath?: string;
  image?: string;
  ogImage?: string;
  imageAlt?: string;
  keywords?: string[] | string;
  noIndex?: boolean;
  type?: 'website' | 'article';
  ogType?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
}

/**
 * Builds a full Next.js Metadata object (title, description, canonical URL,
 * OpenGraph, Twitter card, robots) from a single options object. Preferred
 * entry point for page-level metadata going forward; generatePageMetadata is
 * kept for backward compatibility with existing call sites.
 */
export function constructMetadata({
  title,
  description,
  path,
  canonicalPath,
  image,
  ogImage,
  imageAlt,
  keywords,
  noIndex = false,
  type = 'website',
  ogType,
  publishedTime,
  modifiedTime,
  authors,
}: ConstructMetadataOptions = {}): Metadata {
  const resolvedTitle = stripBrand(title ?? (defaultMetadata.title as { default: string })?.default ?? SITE_NAME);
  const resolvedDescription = clampDescription(description ?? (defaultMetadata.description as string) ?? '');
  const targetPath = path ?? canonicalPath;
  const url = sanitizeCanonicalUrl(targetPath);
  const resolvedImage = image ?? ogImage ?? DEFAULT_OG_IMAGE;
  const resolvedType = ogType ?? type;

  const parsedKeywords = Array.isArray(keywords)
    ? keywords.join(', ')
    : keywords;

  return {
    // Google cuts long titles and shows the site name on its own line, so a long title goes without the brand.
    title: `${resolvedTitle} | ${SITE_NAME}`.length > MAX_TITLE ? { absolute: resolvedTitle } : resolvedTitle,
    description: resolvedDescription,
    keywords: parsedKeywords,
    alternates: {
      canonical: url,
    },
    robots: noIndex
      ? { index: false, follow: true }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
    openGraph: {
      type: resolvedType,
      locale: 'en_IN',
      siteName: SITE_NAME,
      title: resolvedTitle,
      description: resolvedDescription,
      url,
      images: [
        {
          url: resolvedImage.startsWith('http') ? resolvedImage : `${SITE_URL}${resolvedImage.startsWith('/') ? resolvedImage : `/${resolvedImage}`}`,
          alt: imageAlt ?? resolvedTitle,
        },
      ],
      ...(resolvedType === 'article' && publishedTime ? { publishedTime } : {}),
      ...(resolvedType === 'article' && modifiedTime ? { modifiedTime } : {}),
      ...(resolvedType === 'article' && authors?.length ? { authors } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description: resolvedDescription,
      images: [resolvedImage.startsWith('http') ? resolvedImage : `${SITE_URL}${resolvedImage.startsWith('/') ? resolvedImage : `/${resolvedImage}`}`],
    },
  };
}

/** A single crumb in a breadcrumb trail. `url` may be relative (e.g. "/exams") or absolute. */
export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

/**
 * JSON-LD Schema: WebSite (with SearchAction)
 */
export function getWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    alternateName: ['Taiyari Book', 'taiyaribook.com'],
    url: SITE_URL,
    inLanguage: 'en-IN',
  };
}

/**
 * Builds a schema.org BreadcrumbList JSON-LD object for the given trail.
 * Pass this into <JsonLdScript data={...} />.
 */
export function getBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : sanitizeCanonicalUrl(item.url),
    })),
  };
}

/**
 * Builds a schema.org Organization JSON-LD object describing Taiyari itself.
 * Intended for use on the homepage / about page.
 */
export function getOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description:
      'Free exam preparation for Indian government and entrance exams: verified shift-wise PYQs, CBT mock tests, live government form tracker with dates and fees, results and cut-offs.',
    email: 'support@taiyaribook.com',
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: 'support@taiyaribook.com',
      availableLanguage: ['English', 'Hindi'],
    },
    areaServed: { '@type': 'Country', name: 'India' },
    sameAs: [
      'https://www.instagram.com/taiyaribook',
      'https://www.youtube.com/@Taiyaribookofficial',
    ],
  };
}

/**
 * JSON-LD Schema: FAQPage
 */
export function getFAQJsonLd(faqs: FAQItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

/**
 * JSON-LD Schema: NewsArticle / Article
 */
export function getArticleJsonLd({
  title,
  headline,
  description,
  url,
  publishedDate,
  datePublished,
  modifiedDate,
  dateModified,
  imageUrl = DEFAULT_OG_IMAGE,
  authorName = 'Taiyari Editorial Team',
  publisherName = SITE_NAME,
}: {
  title?: string;
  headline?: string;
  description: string;
  url: string;
  publishedDate?: string;
  datePublished?: string;
  modifiedDate?: string;
  dateModified?: string;
  imageUrl?: string;
  authorName?: string;
  publisherName?: string;
}) {
  const finalTitle = headline || title || 'Taiyari Article';
  const finalPublished = datePublished || publishedDate || new Date().toISOString();
  const finalModified = dateModified || modifiedDate || finalPublished;

  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: finalTitle,
    description: description,
    image: [imageUrl.startsWith('http') ? imageUrl : `${SITE_URL}${imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`}`],
    datePublished: finalPublished,
    dateModified: finalModified,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url.startsWith('http') ? url : sanitizeCanonicalUrl(url),
    },
    author: {
      '@type': 'Organization',
      name: authorName,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: publisherName,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
      },
    },
  };
}

/**
 * JSON-LD Schema: Course / Exam Hub
 */
export function getCourseJsonLd({
  name,
  description,
  url,
  provider = SITE_NAME,
  providerName,
}: {
  name: string;
  description: string;
  url: string;
  provider?: string;
  providerName?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Course',
    name,
    description,
    provider: {
      '@type': 'Organization',
      name: providerName || provider,
      sameAs: SITE_URL,
    },
    url: url.startsWith('http') ? url : sanitizeCanonicalUrl(url),
    isAccessibleForFree: true,
  };
}

/**
 * JSON-LD Schema: Quiz / Examination
 */
export function getQuizJsonLd({
  name,
  description,
  url,
  questionsCount,
  educationalLevel,
}: {
  name: string;
  description: string;
  url: string;
  questionsCount?: number;
  educationalLevel?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Quiz',
    name,
    description,
    url: url.startsWith('http') ? url : sanitizeCanonicalUrl(url),
    isAccessibleForFree: true,
    ...(educationalLevel ? { educationalLevel } : {}),
    ...(questionsCount ? { numberOfQuestions: questionsCount } : {}),
  };
}

/**
 * Renders a JSON-LD <script> tag for structured data. Accepts a single
 * schema object or an array of schema objects (rendered as separate scripts).
 */
export function JsonLdScript({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
  const items = Array.isArray(data) ? data : [data];

  return (
    <>
      {items.map((item, index) => (
        <script
          key={index}
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(item).replace(/</g, '\\u003c'),
          }}
        />
      ))}
    </>
  );
}
