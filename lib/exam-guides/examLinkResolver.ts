import type { GuideResourceLink } from './types.ts';

export const CANONICAL_DOMAIN = 'https://www.taiyaribook.com';

/**
 * Derives verified, contextual internal TaiyariBook links for any canonical exam slug.
 * Appends standard attribution UTM query params for analytics tracking.
 */
export function resolveExamGuideLinks(
  examSlug: string,
  examName: string,
  year = 2026
): GuideResourceLink[] {
  const normalizedSlug = examSlug.toLowerCase().trim();
  const campaign = `${normalizedSlug.replace(/[^a-z0-9]+/g, '_')}_${year}_guide`;

  const buildUrl = (pathname: string, extraQuery?: string): string => {
    const base = `${CANONICAL_DOMAIN}${pathname}`;
    const tracking = `utm_source=exam_guide&utm_medium=pdf&utm_campaign=${campaign}`;
    const separator = pathname.includes('?') ? '&' : '?';
    const query = extraQuery ? `${extraQuery}&${tracking}` : tracking;
    return `${base}${separator}${query}`;
  };

  const buildShortUrl = (actionSuffix: string): { shortSlug: string; shortUrl: string } => {
    const shortSlug = `${normalizedSlug}-${actionSuffix}`;
    return {
      shortSlug,
      shortUrl: `${CANONICAL_DOMAIN}/g/${shortSlug}`,
    };
  };

  const pyqShort = buildShortUrl('pyq');
  const practiceShort = buildShortUrl('practice');
  const mockShort = buildShortUrl('mock');
  const caShort = buildShortUrl('ca');
  const liveFormShort = buildShortUrl('recruitment');
  const notesShort = buildShortUrl('notes');

  return [
    {
      type: 'pyq',
      label: `Explore ${examName} PYQs`,
      url: buildUrl(`/exams/${normalizedSlug}/pyqs`),
      shortSlug: pyqShort.shortSlug,
      shortUrl: pyqShort.shortUrl,
      description: 'Practice authentic previous-year question papers with detailed step-by-step verified explanations.',
      iconName: 'BookOpen',
      qrEnabled: true,
      trackingCampaign: campaign,
      isActive: true,
    },
    {
      type: 'practice',
      label: `Practice ${examName} Questions`,
      url: buildUrl(`/exams/${normalizedSlug}`),
      shortSlug: practiceShort.shortSlug,
      shortUrl: practiceShort.shortUrl,
      description: 'Topic-wise and section-wise practice drills aligned strictly with the latest examination pattern.',
      iconName: 'Target',
      qrEnabled: true,
      trackingCampaign: campaign,
      isActive: true,
    },
    {
      type: 'mock',
      label: `Take ${examName} Mock Tests`,
      url: buildUrl('/mock-tests', `exam=${normalizedSlug}`),
      shortSlug: mockShort.shortSlug,
      shortUrl: mockShort.shortUrl,
      description: 'Full-length computer-based tests with all-India percentile ranking and speed-accuracy breakdown.',
      iconName: 'Clock',
      qrEnabled: true,
      trackingCampaign: campaign,
      isActive: true,
    },
    {
      type: 'current_affairs',
      label: 'Prepare Daily Current Affairs',
      url: buildUrl('/current-affairs'),
      shortSlug: caShort.shortSlug,
      shortUrl: caShort.shortUrl,
      description: 'Curated daily exam-oriented news, monthly roundups, and bilingual practice quizzes.',
      iconName: 'Sparkles',
      qrEnabled: true,
      trackingCampaign: campaign,
      isActive: true,
    },
    {
      type: 'live_form',
      label: `View ${examName} Recruitment Updates`,
      url: buildUrl(`/live-forms/${normalizedSlug}`),
      shortSlug: liveFormShort.shortSlug,
      shortUrl: liveFormShort.shortUrl,
      description: 'Track official vacancy notices, admit card dates, exam schedule announcements, and cutoffs.',
      iconName: 'FileCheck',
      qrEnabled: true,
      trackingCampaign: campaign,
      isActive: true,
    },
    {
      type: 'study_material',
      label: 'Structured Study Material & Notes',
      url: buildUrl('/study-material', `exam=${normalizedSlug}`),
      shortSlug: notesShort.shortSlug,
      shortUrl: notesShort.shortUrl,
      description: 'Handcrafted revision notes, formula sheets, and key concept summaries designed by toppers.',
      iconName: 'Layers',
      qrEnabled: true,
      trackingCampaign: campaign,
      isActive: true,
    },
  ];
}
