'use client';

import React from 'react';
import Link from 'next/link';
import { Video, Calendar, Eye, ArrowRight, Clock } from 'lucide-react';
import { LivePromoData } from './types';

interface HeroSlideLiveProps {
  data: LivePromoData;
}

export function HeroSlideLive({ data }: HeroSlideLiveProps) {
  // CMS labels often already start with "Upcoming:"; strip it so the badge never reads "UPCOMING: UPCOMING:".
  const badgeLabel = (data.badgeLabel || '').replace(/^\s*upcoming\s*[:\-–]\s*/i, '').trim() || 'Live soon';
  return (
    <>
      {/* ─────────────────────────────────────────────────────────── */}
      {/* 1. DEDICATED MOBILE PRESENTATION (< lg / 320px–767px)      */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="block lg:hidden text-center space-y-2 px-1 py-1">
        {/* Live Soon Badge */}
        <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold tracking-wide backdrop-blur-md">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
          <span className="truncate max-w-[180px]">
            UPCOMING: <strong className="text-white font-extrabold">{badgeLabel}</strong>
          </span>
        </div>

        {/* Heading */}
        <h2 className="text-lg sm:text-xl font-black tracking-tight leading-snug text-white">
          {data.headlinePrefix}{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-300 to-indigo-200">
            {data.headlineAccent}
          </span>
        </h2>

        {/* Compact Description (1 line) */}
        <p className="text-[11px] sm:text-xs text-slate-300 max-w-xs sm:max-w-md mx-auto leading-relaxed line-clamp-1">
          {data.description}
        </p>

        {/* Action Buttons */}
        <div className="flex items-center justify-center gap-2 pt-1 max-w-xs mx-auto">
          <Link
            href={data.primaryCta.href}
            className="flex-1 min-h-[38px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-indigo-600 hover:from-amber-500 text-white font-bold text-xs shadow-sm shadow-amber-900/30 transition-all flex items-center justify-center space-x-1.5"
          >
            <Clock className="w-3.5 h-3.5 text-amber-200 shrink-0" />
            <span className="truncate">{data.primaryCta.label}</span>
          </Link>
          <Link
            href={data.secondaryCta.href}
            className="min-h-[38px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 font-semibold text-xs transition-all flex items-center justify-center space-x-1"
          >
            <Calendar className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>Schedule</span>
          </Link>
        </div>

        {/* Micro Stats Strip */}
        <div className="flex items-center justify-center gap-2.5 pt-1 text-[10px] text-slate-400 font-medium">
          {data.stats.map((stat, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <span className="text-slate-600">•</span>}
              <span className="text-slate-300 font-semibold">{stat.title}</span>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* 2. APPROVED DESKTOP / TABLET PRESENTATION (>= lg / UNCHANGED) */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-10 lg:gap-12 items-center min-h-[520px]">
        {/* Left Hero Content */}
        <div className="lg:col-span-7 space-y-6 text-left">
          {/* Live Soon Badge */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-bold tracking-wider backdrop-blur-md">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
            </span>
            <span>
              UPCOMING: <strong className="text-white font-extrabold">{badgeLabel}</strong>
            </span>
            <span className="ml-2 px-2 py-0.5 rounded-full bg-amber-400/20 text-[10px] font-black text-amber-300">
              Interactive
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none">
            {data.headlinePrefix}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-300 to-indigo-200">
              {data.headlineAccent}
            </span>
          </h1>

          <p className="text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-0 leading-relaxed">
            {data.description}
          </p>

          <div className="flex flex-row items-center justify-start gap-3.5 pt-2">
            <Link
              href={data.primaryCta.href}
              className="w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-indigo-600 hover:from-amber-500 hover:to-indigo-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-amber-900/40 hover:shadow-orange-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 group"
            >
              <Clock className="w-4 h-4 text-amber-200" />
              <span>{data.primaryCta.label}</span>
            </Link>
            <Link
              href={data.secondaryCta.href}
              className="w-auto px-7 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 font-semibold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
            >
              <Calendar className="w-4 h-4 text-brand-300" />
              <span>{data.secondaryCta.label}</span>
            </Link>
          </div>

          {/* Feature / Stats Strip */}
          <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/80 max-w-lg mx-0 text-left">
            {data.stats.map((stat, idx) => (
              <div key={idx}>
                <div className="text-xl sm:text-2xl font-black text-white">{stat.title}</div>
                <div className="text-[11px] sm:text-xs text-slate-400">{stat.subtitle}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Hero Premium Live Soon Card */}
        <div className="lg:col-span-5">
          <div className="relative p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-xl space-y-5">
            {/* Header Row */}
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-bold tracking-wider uppercase">
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                </span>
                <span>{data.rightCard.badgeText}</span>
              </div>
              <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                {data.rightCard.sessionTag}
              </span>
            </div>

            {/* Large 16:9 Promotional Poster Area */}
            <Link
              href={data.rightCard.ctaHref}
              className="relative block w-full aspect-[16/9] rounded-2xl overflow-hidden border border-slate-700/60 bg-slate-950 group cursor-pointer shadow-lg shadow-black/50"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-slate-950 via-slate-900 to-amber-950/40 flex flex-col justify-end p-3.5">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(245,158,11,0.22),transparent_65%)]"></div>
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]"></div>

                {/* Center Broadcast Live Icon */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-amber-500/15 backdrop-blur-md border border-amber-400/30 flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:bg-amber-500/25 transition-all duration-300">
                    <Video className="w-6 h-6 text-amber-300" />
                  </div>
                </div>

                {/* Lower Inset Tag: Coming Soon + Schedule Reservation */}
                <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold text-slate-300 bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-xl border border-white/10">
                  <span className="text-amber-300 font-bold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                    {data.rightCard.statusTag}
                  </span>
                  <span className="text-slate-300 font-mono text-[10px] tracking-wide">
                    {data.rightCard.scheduleText || 'Schedule TBA'}
                  </span>
                </div>
              </div>
            </Link>

            {/* Content Area */}
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
                {data.rightCard.sessionTitle}
              </h2>
              <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                {data.rightCard.sessionDescription}
              </p>
            </div>

            {/* View Details CTA */}
            <Link
              href={data.rightCard.ctaHref}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-indigo-600 hover:from-amber-500 hover:to-indigo-500 text-white font-bold text-sm text-center shadow-lg shadow-amber-900/30 transition-all flex items-center justify-center space-x-2 group"
            >
              <Eye className="w-4 h-4 text-amber-200" />
              <span>{data.rightCard.ctaLabel}</span>
              <ArrowRight className="w-3.5 h-3.5 text-white/70 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default HeroSlideLive;
