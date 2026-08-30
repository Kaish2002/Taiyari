import React from 'react';
import type { Metadata } from 'next';

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://taiyaribook.com';
export const SITE_NAME = 'TaiyariBook';
export const DEFAULT_OG_IMAGE = `${SITE_URL}/logo.png`;

export interface BreadcrumbItem {
  name: string;
  url: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}

/**
 * Generate standard SEO Metadata with canonical and OpenGraph
 */
export function constructMetadata({
  title,
  description,
  canonicalPath,
  ogImage = DEFAULT_OG_IMAGE,
  ogType = 'website',
  noIndex = false,
  keywords,
  publishedTime,
  modifiedTime,
}: {
  title: string;
  description: string;
  canonicalPath: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  noIndex?: boolean;
  keywords?: string[] | string;
  publishedTime?: string;
  modifiedTime?: string;
}): Metadata {
  const canonicalUrl = `${SITE_URL}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

  const parsedKeywords = Array.isArray(keywords)
    ? keywords
    : keywords
    ? keywords.split(',').map((k) => k.trim())
    : [
        'Competitive Exam Preparation',
        'Previous Year Questions',
        'PYQs',
        'Online Mock Tests',
        'Government Job Notifications',
        'Live Forms',
        'Daily Current Affairs',
        'SSC CGL',
        'UPSC CSE',
        'NEET UG',
        'CUET UG',
      ];

  return {
    title: fullTitle,
    description,
    keywords: parsedKeywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
          },
        }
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
      title: fullTitle,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      images: [
        {
          url: ogImage.startsWith('http') ? ogImage : `${SITE_URL}${ogImage}`,
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      type: ogType,
      locale: 'en_IN',
      ...(publishedTime && { publishedTime }),
      ...(modifiedTime && { modifiedTime }),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [ogImage.startsWith('http') ? ogImage : `${SITE_URL}${ogImage}`],
      creator: '@taiyaribook',
      site: '@taiyaribook',
    },
  };
}

/**
 * JSON-LD Schema: WebSite (with SearchAction)
 */
export function getWebSiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/exams?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

/**
 * JSON-LD Schema: Organization
 */
export function getOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'EducationalOrganization',
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/logo.png`,
    description:
      'TaiyariBook is an exam preparation and testing platform providing verified shift PYQs, CBT mock tests, live government application alerts, and daily current affairs.',
    sameAs: [
      'https://www.youtube.com/@Taiyaribookofficial',
      'https://www.instagram.com/taiyaribook',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      email: 'support@taiyaribook.com',
      contactType: 'customer support',
      areaServed: 'IN',
      availableLanguage: ['English', 'Hindi'],
    },
  };
}

/**
 * JSON-LD Schema: BreadcrumbList
 */
export function getBreadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url.startsWith('http') ? item.url : `${SITE_URL}${item.url.startsWith('/') ? item.url : `/${item.url}`}`,
    })),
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
  authorName = 'TaiyariBook Editorial Team',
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
  const finalTitle = headline || title || 'TaiyariBook Article';
  const finalPublished = datePublished || publishedDate || new Date().toISOString();
  const finalModified = dateModified || modifiedDate || finalPublished;

  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: finalTitle,
    description: description,
    image: [imageUrl.startsWith('http') ? imageUrl : `${SITE_URL}${imageUrl}`],
    datePublished: finalPublished,
    dateModified: finalModified,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url.startsWith('http') ? url : `${SITE_URL}${url}`,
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
    url: url.startsWith('http') ? url : `${SITE_URL}${url}`,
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
    url: url.startsWith('http') ? url : `${SITE_URL}${url}`,
    isAccessibleForFree: true,
    ...(educationalLevel ? { educationalLevel } : {}),
    ...(questionsCount ? { numberOfQuestions: questionsCount } : {}),
  };
}

/**
 * Helper component for rendering Schema.org JSON-LD scripts safely
 */
export function JsonLdScript({ data }: { data: Record<string, any> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
