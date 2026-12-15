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
  CheckCircle2,
  Play,
  Pause,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { LiveNotificationSettings, NotificationItem } from '@/lib/types';
import { 
  DEFAULT_LIVE_NOTIFICATION_SETTINGS, 
  BADGE_ICONS, 
  filterActiveNotifications 
} from '@/lib/cms/notifications';

const speedSecondsMap = {
  slow: '45s',
  normal: '28s',
  fast: '16s',
};

export function LiveNotificationStrip() {
  const [settings, setSettings] = useState<LiveNotificationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);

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

  // Graceful hide: If loading, disabled, or 0 active items -> render nothing (zero empty space)
  if (loading || !settings || !settings.strip.enabled || activeItems.length === 0) {
    return null;
  }

  const { strip, badge } = settings;
  const paused = isManuallyPaused || (strip.pauseOnHover && isHovered);

  return (
    <div className="relative z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 sm:-mt-7">
      <div
        role="region"
        aria-label="Latest exam notifications"
        className="flex items-stretch overflow-hidden rounded-2xl bg-white shadow-xl shadow-slate-900/[0.07] ring-1 ring-slate-200/80"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Left: label block */}
        {badge.visible && (
          <div className="relative flex shrink-0 items-center gap-2 bg-gradient-to-br from-rose-500 to-red-600 pl-3 pr-5 sm:pl-4 sm:pr-6 text-white [clip-path:polygon(0_0,100%_0,calc(100%-12px)_100%,0_100%)]">
            <span className="relative flex h-2.5 w-2.5">
              {badge.pulse && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white/80" />}
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
            </span>
            <span className="hidden sm:inline text-sm font-bold tracking-tight whitespace-nowrap">
              {badge.text && badge.text.toUpperCase() !== 'LIVE' ? badge.text : 'Live updates'}
            </span>
            <span className="sm:hidden text-xs font-bold whitespace-nowrap">Live</span>
          </div>
        )}

        {/* Center: ticker with soft edge fades */}
        <div className="relative flex-1 min-w-0 overflow-hidden py-3 sm:py-3.5 [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_94%,transparent)]">
          <div
            className="inline-flex items-center whitespace-nowrap"
            style={{
              animation: `liveStripTicker ${speedSecondsMap[strip.animationSpeed]} linear infinite ${
                strip.animationDirection === 'right' ? 'reverse' : 'normal'
              }`,
              animationPlayState: paused ? 'paused' : 'running',
            }}
          >
            {[...activeItems, ...activeItems].map((item, idx) => {
              const content = (
                <span className="group inline-flex items-center gap-2.5 px-5 sm:px-6 text-[13px] sm:text-sm text-slate-700">
                  {item.important ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 ring-1 ring-rose-200">
                      <Flame className="h-3 w-3" /> Important
                    </span>
                  ) : (
                    <Bell className="h-3.5 w-3.5 shrink-0 text-brand-500" />
                  )}
                  <span className="font-medium group-hover:text-brand-700 group-hover:underline underline-offset-2">{item.text}</span>
                  {item.isExternal && <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />}
                  <span aria-hidden="true" className="ml-3 h-1 w-1 rounded-full bg-slate-300" />
                </span>
              );
              return item.isExternal ? (
                <a key={`${item.id}-${idx}`} href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={idx >= activeItems.length ? -1 : 0}>
                  {content}
                </a>
              ) : (
                <Link key={`${item.id}-${idx}`} href={item.url} tabIndex={idx >= activeItems.length ? -1 : 0}>
                  {content}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Right: controls */}
        <div className="flex shrink-0 items-center gap-1 border-l border-slate-100 px-2 sm:px-3">
          <button
            type="button"
            onClick={() => setIsManuallyPaused((v) => !v)}
            aria-label={isManuallyPaused ? 'Resume notifications' : 'Pause notifications'}
            className="hidden sm:flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            {isManuallyPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </button>
          {strip.showViewAll && (
            <Link
              href={strip.viewAllUrl || '/live-forms'}
              className="inline-flex items-center gap-1 rounded-lg px-2 sm:px-3 py-1.5 text-xs sm:text-sm font-semibold text-brand-700 hover:bg-brand-50 whitespace-nowrap"
            >
              <span className="hidden sm:inline">{strip.viewAllLabel || 'View all'}</span>
              <span className="sm:hidden">All</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes liveStripTicker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        @media (prefers-reduced-motion: reduce) {
          [aria-label="Latest exam notifications"] [style*="liveStripTicker"] { animation-duration: 120s !important; }
        }
      ` }} />
    </div>
  );
}

export default LiveNotificationStrip;
