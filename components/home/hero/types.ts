export interface YouTubePromoData {
  id: string;
  url: string;
  badgeLabel: string;
  channelName: string;
  headlinePrefix: string;
  headlineAccent: string;
  description: string;
  primaryCta: {
    label: string;
    href: string;
  };
  secondaryCta: {
    label: string;
    href: string;
  };
  stats: Array<{
    title: string;
    subtitle: string;
  }>;
  rightCard: {
    badgeText: string;
    channelTag: string;
    videoTitle: string;
    videoDescription: string;
    subTag: string;
    duration?: string;
    ctaLabel: string;
    ctaHref: string;
    thumbnailUrl?: string;
  };
}

export interface LivePromoData {
  id: string;
  badgeLabel: string;
  categoryTag: string;
  headlinePrefix: string;
  headlineAccent: string;
  description: string;
  primaryCta: {
    label: string;
    href: string;
  };
  secondaryCta: {
    label: string;
    href: string;
  };
  stats: Array<{
    title: string;
    subtitle: string;
  }>;
  rightCard: {
    badgeText: string;
    sessionTag: string;
    sessionTitle: string;
    sessionDescription: string;
    statusTag: string;
    scheduleText?: string;
    ctaLabel: string;
    ctaHref: string;
    posterUrl?: string;
  };
}

export interface HeroSlideMockProps {
  showTargetBadge: boolean;
  targetExamName: string;
  targetExamSlug: string;
  isPersonalizedMode: boolean;
  hasTargetMocks: boolean;
  heroMockCandidate: any;
  setIsProfileModalOpen: (open: boolean) => void;
  isAdmin?: boolean;
  cmsSlide?: {
    title?: string | null;
    subtitle?: string | null;
    description?: string | null;
    badgeText?: string | null;
    ctaPrimaryLabel?: string | null;
    ctaPrimaryUrl?: string | null;
    ctaSecondaryLabel?: string | null;
    ctaSecondaryUrl?: string | null;
    extraData?: any;
  };
}

