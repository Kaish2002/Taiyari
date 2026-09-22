/**
 * Centralized Social & Community Channels Configuration
 * Single source of truth for Telegram, WhatsApp, and social media channels.
 * Prioritizes environment variables, with fallback to verified platform communities.
 */

export interface SocialChannelsConfig {
  telegram?: {
    url: string | null;
    handle: string;
    label: string;
    defaultCtaText: string;
    badgeText: string;
  } | null;
  whatsapp: {
    url: string;
    handle: string;
    label: string;
    defaultCtaText: string;
    badgeText: string;
  };
  youtube: {
    url: string;
    handle: string;
  };
  instagram: {
    url: string;
    handle: string;
  };
  twitter: {
    url: string;
    handle: string;
  };
}

export const DEFAULT_SOCIAL_CHANNELS: SocialChannelsConfig = {
  telegram: process.env.NEXT_PUBLIC_TELEGRAM_URL
    ? {
        url: process.env.NEXT_PUBLIC_TELEGRAM_URL,
        handle: '@taiyaribook',
        label: 'Telegram Channel',
        defaultCtaText: 'Join Telegram Channel',
        badgeText: 'Instant Alerts',
      }
    : null,
  whatsapp: {
    url: process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL || 'https://whatsapp.com/channel/0029VbDREGRFnSzH6VoobR1W',
    handle: 'TaiyariBook Updates',
    label: 'WhatsApp Channel',
    defaultCtaText: 'Join WhatsApp Channel',
    badgeText: 'Daily Updates',
  },
  youtube: {
    url: 'https://www.youtube.com/@Taiyaribookofficial',
    handle: '@Taiyaribookofficial',
  },
  instagram: {
    url: 'https://www.instagram.com/taiyaribook',
    handle: '@taiyaribook',
  },
  twitter: {
    url: 'https://twitter.com/taiyaribook',
    handle: '@taiyaribook',
  },
};

/**
 * Returns the active Telegram URL from config or optional dynamic website settings.
 * Returns null if no active Telegram URL is configured.
 */
export function getTelegramUrl(overrideUrl?: string | null): string | null {
  if (overrideUrl && overrideUrl.trim().length > 0) {
    return overrideUrl.trim();
  }
  return DEFAULT_SOCIAL_CHANNELS.telegram?.url || null;
}

/**
 * Returns the active WhatsApp channel URL from config or optional dynamic website settings.
 */
export function getWhatsAppChannelUrl(overrideUrl?: string | null): string {
  if (overrideUrl && overrideUrl.trim().length > 0) {
    return overrideUrl.trim();
  }
  return DEFAULT_SOCIAL_CHANNELS.whatsapp.url;
}
