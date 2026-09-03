'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import { HeroSlideMockProps } from './types';
import { defaultYouTubePromo, defaultLivePromo } from './promoData';
import { HeroSlideMock } from './HeroSlideMock';
import { HeroSlideYouTube } from './HeroSlideYouTube';
import { HeroSlideLive } from './HeroSlideLive';

interface HeroCarouselProps extends HeroSlideMockProps {
  autoRotateInterval?: number; // default 5000ms (5 seconds)
}

const ambientGlowMap = [
  'bg-[radial-gradient(circle_at_80%_30%,rgba(79,70,229,0.20)_0%,transparent_65%)]',
  'bg-[radial-gradient(circle_at_80%_30%,rgba(225,29,72,0.16)_0%,transparent_65%)]',
  'bg-[radial-gradient(circle_at_80%_30%,rgba(245,158,11,0.18)_0%,transparent_65%)]',
];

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
  const totalSlides = 3;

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

  // Continuous auto-rotation every 5 seconds (never paused by mouse position or page focus)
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

  return (
    <section
      role="region"
      aria-label="TaiyariBook Homepage Hero Carousel"
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden bg-gradient-to-b from-brand-950 via-slate-900 to-slate-900 text-white pt-10 pb-12 lg:pt-14 lg:pb-16"
    >
      {/* Dynamic Ambient Glow matching Slide Accent */}
      <div
        className={`absolute inset-0 transition-all duration-700 pointer-events-none ${ambientGlowMap[currentSlide]}`}
      />

      {/* Blueprint Grid Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:24px_24px] opacity-20 pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Sleek Top Progress Bar */}
        <div className="w-full max-w-xs sm:max-w-md mx-auto mb-6 flex items-center justify-between gap-2">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="flex-1 h-1 bg-slate-800/90 rounded-full overflow-hidden cursor-pointer"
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
        <div className="relative min-h-[520px]">
          {/* SLIDE 1: COMPETITIVE EXAM / MOCK TEST */}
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

          {/* SLIDE 2: YOUTUBE TV */}
          <div
            className={`transition-opacity duration-700 ease-in-out ${
              currentSlide === 1
                ? 'opacity-100 relative z-10'
                : 'opacity-0 absolute inset-0 pointer-events-none'
            }`}
          >
            <HeroSlideYouTube data={defaultYouTubePromo} />
          </div>

          {/* SLIDE 3: LIVE SOON */}
          <div
            className={`transition-opacity duration-700 ease-in-out ${
              currentSlide === 2
                ? 'opacity-100 relative z-10'
                : 'opacity-0 absolute inset-0 pointer-events-none'
            }`}
          >
            <HeroSlideLive data={defaultLivePromo} />
          </div>
        </div>

        {/* CONTROLS SECTION */}
        {isAdmin ? (
          /* Admin-Only Manual Controls (Mock Test, YouTube, Live Soon, Chevrons) */
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-500/20 border border-brand-500/30 text-[10px] font-bold text-brand-300 uppercase tracking-wider">
              <Shield className="w-3 h-3" />
              <span>Admin Preview Controls</span>
            </div>

            <div className="flex items-center gap-2 sm:gap-4">
              <button
                onClick={prevSlide}
                aria-label="Previous Slide"
                className="p-2 rounded-full bg-slate-900/90 border border-slate-700/80 hover:border-slate-500 text-slate-300 hover:text-white transition-all shadow-md hover:scale-105 active:scale-95 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToSlide(0)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    currentSlide === 0
                      ? 'bg-brand-500 text-white shadow-md shadow-brand-500/25'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  Mock Test
                </button>

                <button
                  onClick={() => goToSlide(1)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    currentSlide === 1
                      ? 'bg-rose-500 text-white shadow-md shadow-rose-500/25'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  YouTube
                </button>

                <button
                  onClick={() => goToSlide(2)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                    currentSlide === 2
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  Live Soon
                </button>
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
          /* Public / Regular User View: Minimal, Elegant Slide Indicator Dots (no bulky buttons or labels) */
          <div className="mt-6 flex items-center justify-center gap-2">
            {[0, 1, 2].map((idx) => (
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
