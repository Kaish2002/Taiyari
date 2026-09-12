'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { 
  ChevronRight, 
  ExternalLink, 
  Zap, 
  Bell, 
  Flame, 
  Sparkles, 
  Radio, 
  Shield, 
  AlertCircle,
  Megaphone,
  CheckCircle2
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveNotificationSettings, NotificationItem } from '@/lib/types';
import { 
  DEFAULT_LIVE_NOTIFICATION_SETTINGS, 
  BADGE_ICONS, 
  filterActiveNotifications 
} from '@/lib/cms/notifications';

const radiusClassMap = {
  none: 'rounded-none',
  sm: 'rounded-lg sm:rounded-xl',
  md: 'rounded-xl sm:rounded-2xl',
  lg: 'rounded-2xl sm:rounded-3xl',
  full: 'rounded-full',
};

const heightClassMap = {
  compact: 'py-1.5 min-h-[34px] text-xs',
  normal: 'py-2 sm:py-2.5 min-h-[42px] text-xs sm:text-sm',
  spacious: 'py-3 min-h-[50px] text-xs sm:text-sm',
};

const speedSecondsMap = {
  slow: '45s',
  normal: '28s',
  fast: '16s',
};

export function LiveNotificationStrip() {
  const [settings, setSettings] = useState<LiveNotificationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    const fetchSettings = async () => {
      try {
        const { data, error } = await supabase
          .from('website_settings')
          .select('*')
          .eq('key', 'live_notifications')
          .maybeSingle();

        if (!isCancelled) {
          if (!error && data && data.value) {
            setSettings({
              strip: {
                ...DEFAULT_LIVE_NOTIFICATION_SETTINGS.strip,
                ...(data.value.strip || {}),
              },
              badge: {
                ...DEFAULT_LIVE_NOTIFICATION_SETTINGS.badge,
                ...(data.value.badge || {}),
              },
              items: Array.isArray(data.value.items)
                ? data.value.items
                : DEFAULT_LIVE_NOTIFICATION_SETTINGS.items,
            });
          } else {
            // Fallback to defaults
            setSettings(DEFAULT_LIVE_NOTIFICATION_SETTINGS);
          }
        }
      } catch (err) {
        console.warn('Fallback to default live notifications:', err);
        if (!isCancelled) {
          setSettings(DEFAULT_LIVE_NOTIFICATION_SETTINGS);
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchSettings();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Filter active notifications
  const activeItems = useMemo(() => {
    if (!settings || !settings.strip.enabled) return [];
    return filterActiveNotifications(settings.items);
  }, [settings]);

  // Resolve Badge Icon Component
  const BadgeIconComponent = useMemo(() => {
    if (!settings) return Zap;
    const found = BADGE_ICONS.find((i) => i.id === settings.badge.icon);
    return found ? found.icon : Zap;
  }, [settings?.badge.icon]);

  // Graceful hide: If loading, disabled, or 0 active items -> render nothing (zero empty space)
  if (loading || !settings || !settings.strip.enabled || activeItems.length === 0) {
    return null;
  }

  const { strip, badge } = settings;

  return (
    <div
      role="region"
      aria-label="Breaking Exam Notifications"
      className="w-full overflow-hidden relative z-30 transition-all duration-300"
      style={{
        backgroundColor: strip.bgColor,
        borderBottom: `1px solid ${strip.borderColor}`,
        color: strip.textColor,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2.5 sm:gap-4 overflow-hidden ${
          radiusClassMap[strip.borderRadius]
        } ${heightClassMap[strip.height]}`}
      >
        {/* Left: Badge */}
        {badge.visible && (
          <div
            style={{
              backgroundColor: badge.bgColor,
              color: badge.textColor,
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full font-black text-[10px] sm:text-xs uppercase tracking-wider shadow-sm select-none"
          >
            {badge.pulse && (
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
            )}
            {badge.icon !== 'none' && (
              <BadgeIconComponent className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            )}
            <span>{badge.text || 'LIVE'}</span>
          </div>
        )}

        {/* Center: Live Notification Items Marquee Ticker */}
        <div className="flex-1 overflow-hidden relative min-w-0 py-0.5">
          <div
            className={`flex items-center gap-6 sm:gap-10 whitespace-nowrap ${
              strip.pauseOnHover && isHovered ? '[animation-play-state:paused]' : ''
            }`}
            style={{
              display: 'inline-flex',
              animation: `liveStripTicker ${speedSecondsMap[strip.animationSpeed]} linear infinite ${
                strip.animationDirection === 'right' ? 'reverse' : 'normal'
              }`,
            }}
          >
            {/* Duplicated for seamless infinite ticker flow */}
            {[...activeItems, ...activeItems].map((item, idx) => {
              const content = (
                <div className="inline-flex items-center gap-2 font-medium group cursor-pointer">
                  {item.important && (
                    <span
                      style={{
                        backgroundColor: `${strip.accentColor}25`,
                        color: strip.accentColor,
                        borderColor: strip.accentColor,
                      }}
                      className="px-1.5 py-0.2 rounded text-[9px] sm:text-[10px] font-black uppercase tracking-wider border shrink-0"
                    >
                      IMPORTANT
                    </span>
                  )}
                  <span className="hover:underline transition-all">
                    {item.text}
                  </span>
                  {item.isExternal ? (
                    <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100 transition-opacity shrink-0" />
                  ) : null}
                  <span className="opacity-25 mx-2 text-xs select-none">•</span>
                </div>
              );

              if (item.isExternal) {
                return (
                  <a
                    key={`${item.id}-${idx}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-inherit hover:opacity-90 transition-opacity"
                  >
                    {content}
                  </a>
                );
              }

              return (
                <Link
                  key={`${item.id}-${idx}`}
                  href={item.url}
                  className="inline-flex items-center text-inherit hover:opacity-90 transition-opacity"
                >
                  {content}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right: "View All" CTA Button */}
        {strip.showViewAll && (
          <div className="shrink-0 flex items-center pl-1 sm:pl-2">
            <Link
              href={strip.viewAllUrl || '/live-forms'}
              style={{ color: strip.accentColor }}
              className="font-bold text-[10px] sm:text-xs inline-flex items-center gap-1 hover:underline active:opacity-80 transition-opacity whitespace-nowrap"
            >
              <span>{strip.viewAllLabel || 'View All'}</span>
              <ChevronRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Embedded CSS Keyframes for Smooth Marquee */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes liveStripTicker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      ` }} />
    </div>
  );
}

export default LiveNotificationStrip;
