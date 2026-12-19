import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const allowRoutes = [
    '/',
    '/exams',
    '/exams/*',
    '/pyqs',
    '/pyqs/*',
    '/practice-sets',
    '/practice-sets/*',
    '/current-affairs',
    '/current-affairs/*',
    '/live-forms',
    '/live-forms/*',
    '/exam-guides',
    '/exam-guides/*',
    '/mock-tests',
    '/mock-tests/*',
    '/results',
    '/results/*',
    '/study-material',
    '/about',
    '/support',
    '/privacy-policy',
  ];

  const disallowRoutes = [
    '/admin',
    '/admin/*',
    '/dashboard',
    '/dashboard/*',
    '/bookmarks',
    '/bookmarks/*',
    '/auth',
    '/auth/*',
    '/onboarding',
    '/onboarding/*',
    '/revision',
    '/revision/*',
    '/api/*',
    '/pyqs/practice',
    '/*/attempt',
    '/*/attempt/*',
    '/*/result/*',
    '/*?*q=*',
    '/*?*search=*',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: allowRoutes,
        disallow: disallowRoutes,
      },
      {
        userAgent: 'Googlebot',
        allow: allowRoutes,
        disallow: disallowRoutes,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
