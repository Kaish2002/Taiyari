'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Shield, Play, ArrowRight, ExternalLink } from 'lucide-react';
import { HeroSlideMockProps } from './types';
import { defaultYouTubePromo, defaultLivePromo } from './promoData';
import { HeroSlideMock } from './HeroSlideMock';
import { HeroSlideYouTube } from './HeroSlideYouTube';
import { HeroSlideLive } from './HeroSlideLive';
import { supabase } from '@/lib/supabase/client';
import { HomeHeroSlide } from '@/lib/types';

interface HeroCarouselProps extends HeroSlideMockProps {
  autoRotateInterval?: number; // default 5000ms (5 seconds)
}

const ambientGlowMap = [
  'bg-[radial-gradient(circle_at_80%_30%,rgba(79,70,229,0.20)_0%,transparent_65%)]',
  'bg-[radial-gradient(circle_at_80%_30%,rgba(225,29,72,0.16)_0%,transparent_65%)]',
  'bg-[radial-gradient(circle_at_80%_30%,rgba(245,158,11,0.18)_0%,transparent_65%)]',
  'bg-[radial-gradient(circle_at_80%_30%,rgba(168,85,247,0.18)_0%,transparent_65%)]',
];

const sanitizeUrl = (url?: string | null): string => {
  if (!url) return '#';
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '#';
};

export function HeroCarousel({
  showTargetBadge,
  targetExamName,
  targetExamSlug,
  isPersonalizedMode,
  hasTargetMocks,
  heroMockCandidate,
  setIsProfileModalOpen,
  isAdmin = false,
  autoRotateInterval = 5000,
}: HeroCarouselProps) {
  const [currentSlide, setCurrentSlide] = useState<number>(0);
  const [cmsSlides, setCmsSlides] = useState<HomeHeroSlide[]>([]);
  const [loadingCms, setLoadingCms] = useState(true);

  // Fetch published CMS slides from Supabase
  useEffect(() => {
    const fetchCmsSlides = async () => {
      try {
        const now = new Date().toISOString();
        const { data, error } = await supabase
          .from('home_hero_slides')
          .select('*')
          .eq('status', 'published')
          .order('display_order', { ascending: true });

        if (!error && data && data.length > 0) {
          // Filter by scheduling window if dates are set
          const activeSlides = data.filter((slide: HomeHeroSlide) => {
            if (slide.start_time && new Date(slide.start_time).toISOString() > now) {
              return false;
            }
            if (slide.end_time && new Date(slide.end_time).toISOString() < now) {
              return false;
            }
            return true;
          });

          if (activeSlides.length > 0) {
            setCmsSlides(activeSlides);
          }
        }
      } catch (err) {
        console.warn('Fallback to static hero slides:', err);
      } finally {
        setLoadingCms(false);
      }
    };

    fetchCmsSlides();
  }, []);

  const totalSlides = cmsSlides.length > 0 ? cmsSlides.length : 3;

  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const nextSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const prevSlide = useCallback(() => {
    setCurrentSlide((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
  };

  // Continuous auto-rotation
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % totalSlides);
    }, autoRotateInterval);

    return () => clearInterval(timer);
  }, [autoRotateInterval, totalSlides]);

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowLeft') {
      prevSlide();
    } else if (e.key === 'ArrowRight') {
      nextSlide();
    }
  };

  // Touch Swipe for Mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartX.current || !touchEndX.current) return;
    const deltaX = touchStartX.current - touchEndX.current;
    if (deltaX > 50) {
      nextSlide();
    } else if (deltaX < -50) {
      prevSlide();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  // Render individual CMS slide
  const renderCmsSlide = (slide: HomeHeroSlide, idx: number) => {
    if (slide.slide_type === 'mock_test') {
      return (
        <HeroSlideMock
          showTargetBadge={showTargetBadge}
          targetExamName={targetExamName}
          targetExamSlug={targetExamSlug}
          isPersonalizedMode={isPersonalizedMode}
          hasTargetMocks={hasTargetMocks}
          heroMockCandidate={heroMockCandidate}
          setIsProfileModalOpen={setIsProfileModalOpen}
          cmsSlide={{
            title: slide.title,
            subtitle: slide.subtitle,
            description: slide.description,
            badgeText: slide.badge_text,
            ctaPrimaryLabel: slide.cta_primary_label,
            ctaPrimaryUrl: slide.cta_primary_url,
            ctaSecondaryLabel: slide.cta_secondary_label,
            ctaSecondaryUrl: slide.cta_secondary_url,
            extraData: slide.extra_data,
          }}
        />
      );
    }

    if (slide.slide_type === 'youtube') {
      const channelDisplayName = slide.extra_data?.channelName || '@taiyaribook';
      const accent = (slide.subtitle && slide.subtitle.trim() !== '')
        ? slide.subtitle.trim()
        : defaultYouTubePromo.headlineAccent;

      let prefix = (slide.title && slide.title.trim() !== '')
        ? slide.title.trim()
        : defaultYouTubePromo.headlinePrefix;

      if (accent && prefix.toLowerCase().endsWith(accent.toLowerCase())) {
        prefix = prefix.slice(0, prefix.length - accent.length).trim();
      }
      if (!prefix) {
        prefix = defaultYouTubePromo.headlinePrefix;
      }

      const mergedYouTube = {
        ...defaultYouTubePromo,
        badgeLabel: slide.badge_text || defaultYouTubePromo.badgeLabel,
        channelName: channelDisplayName,
        headlinePrefix: prefix,
        headlineAccent: accent,
        description: slide.description || defaultYouTubePromo.description,
        url: slide.cta_primary_url || defaultYouTubePromo.url,
        primaryCta: slide.cta_primary_label ? {
          label: slide.cta_primary_label,
          href: slide.cta_primary_url || defaultYouTubePromo.primaryCta.href,
        } : defaultYouTubePromo.primaryCta,
        secondaryCta: slide.cta_secondary_label ? {
          label: slide.cta_secondary_label,
          href: slide.cta_secondary_url || defaultYouTubePromo.secondaryCta.href,
        } : defaultYouTubePromo.secondaryCta,
        rightCard: {
          ...defaultYouTubePromo.rightCard,
          ...(slide.extra_data?.rightCard || {}),
          channelTag: slide.extra_data?.rightCard?.channelTag || channelDisplayName,
          ctaHref: slide.extra_data?.rightCard?.ctaHref || defaultYouTubePromo.rightCard.ctaHref,
        },
        ...(slide.extra_data?.stats ? { stats: slide.extra_data.stats } : {}),
      };
      return <HeroSlideYouTube data={mergedYouTube} />;
    }

    if (slide.slide_type === 'live_promo') {
      const livePrimaryHref =
        slide.cta_primary_url && slide.cta_primary_url !== '/live-classes'
          ? slide.cta_primary_url
          : defaultLivePromo.primaryCta.href;
      const rightCardHref =
        slide.extra_data?.rightCard?.ctaHref && slide.extra_data.rightCard.ctaHref !== '/live-classes'
          ? slide.extra_data.rightCard.ctaHref
          : defaultLivePromo.rightCard.ctaHref;

      const mergedLive = {
        ...defaultLivePromo,
        badgeLabel: slide.badge_text || defaultLivePromo.badgeLabel,
        headlinePrefix: slide.title || defaultLivePromo.headlinePrefix,
        headlineAccent: slide.subtitle || defaultLivePromo.headlineAccent,
        description: slide.description || defaultLivePromo.description,
        primaryCta: slide.cta_primary_label ? {
          label: slide.cta_primary_label,
          href: livePrimaryHref,
        } : {
          ...defaultLivePromo.primaryCta,
          href: livePrimaryHref,
        },
        secondaryCta: slide.cta_secondary_label ? {
          label: slide.cta_secondary_label,
          href: slide.cta_secondary_url || defaultLivePromo.secondaryCta.href,
        } : defaultLivePromo.secondaryCta,
        rightCard: {
          ...defaultLivePromo.rightCard,
          ...(slide.extra_data?.rightCard || {}),
          ctaHref: rightCardHref,
        },
        ...(slide.extra_data?.stats ? { stats: slide.extra_data.stats } : {}),
      };
      return <HeroSlideLive data={mergedLive} />;
    }

    // Custom or Banner Slide
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center min-h-[460px]">
        <div className="lg:col-span-7 space-y-6">
          {slide.badge_text && (
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-500/20 border border-brand-500/30 text-xs font-bold text-brand-300">
              <span>{slide.badge_text}</span>
            </div>
          )}

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-tight">
            {slide.title}{' '}
            {slide.subtitle && (
              <span className="block bg-clip-text text-transparent bg-gradient-to-r from-brand-300 to-indigo-300 mt-1">
                {slide.subtitle}
              </span>
            )}
          </h1>

          {slide.description && (
            <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
              {slide.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {slide.cta_primary_label && (
              <a
                href={sanitizeUrl(slide.cta_primary_url)}
                target={slide.cta_primary_target || '_self'}
                rel={slide.cta_primary_target === '_blank' ? 'noopener noreferrer' : undefined}
                className="px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs sm:text-sm shadow-lg shadow-brand-500/25 flex items-center space-x-2 transition-all"
              >
                <span>{slide.cta_primary_label}</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}

            {slide.cta_secondary_label && (
              <a
                href={sanitizeUrl(slide.cta_secondary_url)}
                target={slide.cta_secondary_target || '_self'}
                rel={slide.cta_secondary_target === '_blank' ? 'noopener noreferrer' : undefined}
                className="px-5 py-3.5 rounded-xl border border-slate-700 bg-slate-800/80 hover:bg-slate-800 text-slate-200 font-bold text-xs sm:text-sm transition-all"
              >
                <span>{slide.cta_secondary_label}</span>
              </a>
            )}
          </div>
        </div>

        {/* Right side featured media card */}
        <div className="lg:col-span-5 flex justify-center">
          {slide.video_url ? (
            <div className="w-full max-w-md rounded-3xl overflow-hidden border border-slate-700/80 bg-slate-800/60 p-6 shadow-2xl space-y-4">
              <div className="aspect-video rounded-2xl bg-slate-900 border border-slate-700 flex items-center justify-center relative overflow-hidden group">
                {slide.image_url ? (
                  <img src={slide.image_url} alt={slide.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <Play className="w-12 h-12 text-brand-400 mx-auto group-hover:scale-110 transition-transform" />
                  </div>
                )}
              </div>
              <a
                href={sanitizeUrl(slide.video_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center justify-center space-x-2 shadow-md"
              >
                <Play className="w-4 h-4 fill-white" />
                <span>Watch Video</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>
            </div>
          ) : slide.image_url ? (
            <div className="w-full max-w-md rounded-3xl overflow-hidden border border-slate-700/80 bg-slate-800/60 p-2 shadow-2xl">
              <img src={slide.image_url} alt={slide.title} className="w-full h-auto rounded-2xl object-cover" />
            </div>
          ) : (
            <div className="w-full max-w-md rounded-3xl border border-slate-800/80 bg-gradient-to-br from-slate-800/50 to-slate-900/50 p-6 shadow-2xl space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-brand-500/20 text-brand-400 flex items-center justify-center font-black">
                ★
              </div>
              <h3 className="text-lg font-bold text-white">{slide.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{slide.description}</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <section
      role="region"
      aria-label="TaiyariBook Homepage Hero Carousel"
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-slate-900 to-slate-900 text-white pt-2.5 pb-3 sm:pt-6 sm:pb-8 lg:pt-14 lg:pb-16"
    >
      {/* Dynamic Ambient Glow matching Slide Accent */}
      <div
        className={`absolute inset-0 transition-all duration-700 pointer-events-none ${
          ambientGlowMap[currentSlide % ambientGlowMap.length]
        }`}
      />

      {/* Blueprint Grid Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:24px_24px] opacity-20 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        {/* Sleek Top Progress Bar */}
        <div className="w-full max-w-[200px] sm:max-w-md mx-auto mb-2 sm:mb-5 flex items-center justify-between gap-1.5">
          {Array.from({ length: totalSlides }).map((_, idx) => (
            <div
              key={idx}
              className="flex-1 h-0.5 sm:h-1 bg-slate-800/90 rounded-full overflow-hidden cursor-pointer"
              onClick={() => goToSlide(idx)}
              title={`Switch to Slide ${idx + 1}`}
            >
              <div
                className={`h-full transition-all duration-500 ease-out ${
                  idx === currentSlide
                    ? 'w-full bg-brand-400 shadow-sm shadow-brand-400/50'
                    : idx < currentSlide
                    ? 'w-full bg-slate-600'
                    : 'w-0 bg-transparent'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Slide Stage Container with Zero Layout Shift */}
        <div className="relative min-h-[160px] sm:min-h-[220px] lg:min-h-[520px]">
          {cmsSlides.length > 0 ? (
            cmsSlides.map((slide, idx) => (
              <div
                key={slide.id}
                className={`transition-opacity duration-700 ease-in-out ${
                  currentSlide === idx
                    ? 'opacity-100 relative z-10'
                    : 'opacity-0 absolute inset-0 pointer-events-none'
                }`}
              >
                {renderCmsSlide(slide, idx)}
              </div>
            ))
          ) : (
            <>
              {/* Fallback Static Slides */}
              <div
                className={`transition-opacity duration-700 ease-in-out ${
                  currentSlide === 0
                    ? 'opacity-100 relative z-10'
                    : 'opacity-0 absolute inset-0 pointer-events-none'
                }`}
              >
                <HeroSlideMock
                  showTargetBadge={showTargetBadge}
                  targetExamName={targetExamName}
                  targetExamSlug={targetExamSlug}
                  isPersonalizedMode={isPersonalizedMode}
                  hasTargetMocks={hasTargetMocks}
                  heroMockCandidate={heroMockCandidate}
                  setIsProfileModalOpen={setIsProfileModalOpen}
                />
              </div>

              <div
                className={`transition-opacity duration-700 ease-in-out ${
                  currentSlide === 1
                    ? 'opacity-100 relative z-10'
                    : 'opacity-0 absolute inset-0 pointer-events-none'
                }`}
              >
                <HeroSlideYouTube data={defaultYouTubePromo} />
              </div>

              <div
                className={`transition-opacity duration-700 ease-in-out ${
                  currentSlide === 2
                    ? 'opacity-100 relative z-10'
                    : 'opacity-0 absolute inset-0 pointer-events-none'
                }`}
              >
                <HeroSlideLive data={defaultLivePromo} />
              </div>
            </>
          )}
        </div>

        {/* CONTROLS SECTION */}
        {isAdmin ? (
          /* Admin-Only Manual Controls */
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-500/20 border border-brand-500/30 text-[10px] font-bold text-brand-300 uppercase tracking-wider">
              <Shield className="w-3 h-3" />
              <span>Admin Preview Controls</span>
              <Link
                href="/admin/website/hero"
                className="text-white underline hover:text-brand-200 ml-1"
                title="Manage in Admin"
              >
                Edit in CMS →
              </Link>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={prevSlide}
                aria-label="Previous Slide"
                className="p-2 rounded-full bg-slate-900/90 border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5 overflow-x-auto max-w-xs sm:max-w-md py-1">
                {Array.from({ length: totalSlides }).map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => goToSlide(idx)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      currentSlide === idx
                        ? 'bg-brand-500 text-white shadow-md shadow-brand-500/25'
                        : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                  >
                    Slide {idx + 1}
                  </button>
                ))}
              </div>

              <button
                onClick={nextSlide}
                aria-label="Next Slide"
                className="p-2 rounded-full bg-slate-900/90 border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Public / Regular User View: Minimal, Elegant Slide Indicator Dots */
          <div className="mt-6 flex items-center justify-center gap-2">
            {Array.from({ length: totalSlides }).map((_, idx) => (
              <button
                key={idx}
                onClick={() => goToSlide(idx)}
                aria-label={`Jump to slide ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  currentSlide === idx
                    ? 'w-7 bg-brand-400 shadow-sm shadow-brand-400/50'
                    : 'w-2 bg-slate-700/80 hover:bg-slate-500'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default HeroCarousel;
