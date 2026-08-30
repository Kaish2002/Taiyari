import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/exams',
          '/exams/*',
          '/pyqs',
          '/pyqs/*',
          '/current-affairs',
          '/current-affairs/*',
          '/live-forms',
          '/live-forms/*',
          '/study-material',
          '/mock-tests',
          '/about',
          '/support',
        ],
        disallow: [
          '/admin',
          '/admin/*',
          '/dashboard',
          '/dashboard/*',
          '/bookmarks',
          '/bookmarks/*',
          '/auth',
          '/auth/*',
          '/mock-tests/*/attempt',
          '/mock-tests/*/result/*',
          '/api/*',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: [
          '/',
          '/exams',
          '/exams/*',
          '/pyqs',
          '/pyqs/*',
          '/current-affairs',
          '/current-affairs/*',
          '/live-forms',
          '/live-forms/*',
          '/study-material',
          '/mock-tests',
          '/about',
          '/support',
        ],
        disallow: [
          '/admin',
          '/admin/*',
          '/dashboard',
          '/dashboard/*',
          '/bookmarks',
          '/bookmarks/*',
          '/auth',
          '/auth/*',
          '/mock-tests/*/attempt',
          '/mock-tests/*/result/*',
          '/api/*',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
