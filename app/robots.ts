import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  const allowRoutes = [
    '/',
    '/llms.txt',
    '/age-calculator',
    '/cgpa-calculator',
    '/terms',
    '/disclaimer',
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
    '/syllabus',
    '/syllabus/*',
    '/hi/syllabus/*',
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
    '/*/attempt',
    '/*/attempt/*',
    '/*/result/*',
    '/*?*q=*',
    '/*?*search=*',
  ];

  // AI search and answer engines. Allowing them lets ChatGPT, Claude, Perplexity, Gemini and
  // Copilot read and cite TaiyariBook pages. Private areas stay blocked for them too.
  const aiCrawlers = [
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'Claude-User',
    'PerplexityBot',
    'Perplexity-User',
    'Google-Extended',
    'Applebot',
    'Applebot-Extended',
    'Bingbot',
    'DuckAssistBot',
    'meta-externalagent',
  ];

  return {
    rules: [
      ...aiCrawlers.map((userAgent) => ({
        userAgent,
        allow: [...allowRoutes, '/llms.txt'],
        disallow: disallowRoutes,
      })),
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
