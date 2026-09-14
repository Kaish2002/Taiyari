import { YouTubePromoData, LivePromoData } from './types';

export const OFFICIAL_YOUTUBE_URL = 'https://www.youtube.com/@Taiyaribookofficial';

export const defaultYouTubePromo: YouTubePromoData = {
  id: 'youtube-promo-1',
  url: OFFICIAL_YOUTUBE_URL,
  badgeLabel: 'CHANNEL: @taiyaribook',
  channelName: '@taiyaribook',
  headlinePrefix: 'Latest Exam Preparation',
  headlineAccent: 'Videos & Analysis',
  description:
    'Watch exam strategy, PYQ analysis, current affairs, preparation guidance and other useful content from TaiyariBook.',
  primaryCta: {
    label: 'Watch on YouTube →',
    href: OFFICIAL_YOUTUBE_URL,
  },
  secondaryCta: {
    label: 'Explore TaiyariBook',
    href: '/pyqs',
  },
  stats: [
    {
      title: 'PYQ Analysis',
      subtitle: 'Shift-wise Video Walkthroughs',
    },
    {
      title: 'Exam Strategy',
      subtitle: 'Topper & Mentor Guides',
    },
    {
      title: 'Current Affairs',
      subtitle: 'Daily Crisp Visual Recaps',
    },
  ],
  rightCard: {
    badgeText: 'Watch on YouTube',
    channelTag: '@taiyaribook',
    videoTitle: 'Latest Exam Preparation Updates & PYQ Shift Strategy',
    videoDescription:
      'In-depth breakdown of official question trends, weightage shifts, and scoring benchmarks.',
    subTag: '⚡ Official Shift Breakdown',
    duration: '18:42 min',
    ctaLabel: 'Watch on YouTube',
    ctaHref: OFFICIAL_YOUTUBE_URL,
  },
};

export const defaultLivePromo: LivePromoData = {
  id: 'live-promo-1',
  badgeLabel: 'UPCOMING: LIVE SOON',
  categoryTag: 'Special Masterclass',
  headlinePrefix: 'Live Classes Built',
  headlineAccent: 'For Serious Aspirants',
  description:
    'Join upcoming TaiyariBook live sessions covering current affairs, PYQs, exam strategy and high-yield topics.',
  primaryCta: {
    label: 'Watch on YouTube →',
    href: OFFICIAL_YOUTUBE_URL,
  },
  secondaryCta: {
    label: 'Explore Classes',
    href: '/exams',
  },
  stats: [
    {
      title: 'Live Sessions',
      subtitle: 'Interactive Masterclasses',
    },
    {
      title: 'Expert Guidance',
      subtitle: 'Direct Mentor Doubt Clearing',
    },
    {
      title: 'Interactive Learning',
      subtitle: 'Live Quizzes & Speed Drills',
    },
  ],
  rightCard: {
    badgeText: 'Live Soon',
    sessionTag: 'Special Masterclass',
    sessionTitle: 'UPSC Current Affairs Live Session',
    sessionDescription:
      'Join upcoming TaiyariBook live sessions covering current affairs, PYQs, and exam strategy.',
    statusTag: 'Coming Soon',
    scheduleText: 'Schedule TBA',
    ctaLabel: 'Watch on YouTube',
    ctaHref: OFFICIAL_YOUTUBE_URL,
  },
};
