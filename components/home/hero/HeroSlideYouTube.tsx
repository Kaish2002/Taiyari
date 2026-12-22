'use client';

import React from 'react';
import Link from 'next/link';
import { Play, Tv, ExternalLink } from 'lucide-react';
import { YouTubePromoData } from './types';

interface HeroSlideYouTubeProps {
  data: YouTubePromoData;
}

export function HeroSlideYouTube({ data }: HeroSlideYouTubeProps) {
  const youtubeUrl = data.url || data.primaryCta.href;
  const prefix = data.headlinePrefix?.trim() || '';
  const accent = data.headlineAccent?.trim() || '';
  const cleanPrefix =
    accent && prefix.toLowerCase().endsWith(accent.toLowerCase())
      ? prefix.slice(0, prefix.length - accent.length).trim()
      : prefix;

  return (
    <>
      {/* ─────────────────────────────────────────────────────────── */}
      {/* 1. DEDICATED MOBILE PRESENTATION (< lg / 320px–767px)      */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="block lg:hidden text-center space-y-2 px-1 py-1">
        {/* Channel Badge */}
        <a
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300 text-[11px] font-bold tracking-wide backdrop-blur-md"
        >
          <svg className="w-3 h-3 text-rose-400 fill-rose-400 shrink-0" viewBox="0 0 24 24">
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
          <span className="truncate max-w-[170px]">
            CHANNEL: <strong className="text-white font-extrabold">{data.channelName}</strong>
          </span>
          <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-[9px] font-black text-rose-300 shrink-0">
            Official
          </span>
        </a>

        {/* Heading */}
        <h2 className="text-lg sm:text-xl font-black tracking-tight leading-snug text-white">
          {cleanPrefix || prefix}{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-indigo-200 to-amber-300">
            {accent}
          </span>
        </h2>

        {/* Short Subtitle */}
        <p className="text-[11px] sm:text-xs text-slate-300 max-w-xs sm:max-w-md mx-auto leading-relaxed line-clamp-1">
          {data.rightCard.videoTitle || data.description}
        </p>

        {/* Primary Action Button */}
        <div className="flex items-center justify-center gap-2 pt-1 max-w-xs mx-auto">
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 min-h-[38px] px-3.5 py-2 rounded-xl bg-gradient-to-r from-rose-600 to-indigo-600 hover:from-rose-500 text-white font-bold text-xs shadow-sm shadow-rose-900/30 flex items-center justify-center space-x-1.5"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>{data.rightCard.ctaLabel}</span>
            <ExternalLink className="w-3 h-3 text-white/80" />
          </a>
          <Link
            href={data.secondaryCta.href}
            className="min-h-[38px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center justify-center space-x-1"
          >
            <Tv className="w-3.5 h-3.5 text-brand-300" />
            <span>Playlist</span>
          </Link>
        </div>

        {/* Micro Trust Strip */}
        <div className="flex items-center justify-center gap-2.5 pt-1 text-[10px] text-slate-400 font-medium">
          <span className="flex items-center gap-1 text-slate-300">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
            Exam Strategy & Paper Analysis
          </span>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* 2. APPROVED DESKTOP / TABLET PRESENTATION (>= lg / UNCHANGED) */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="hidden lg:grid lg:grid-cols-12 gap-10 lg:gap-12 items-center min-h-[520px]">
        {/* Left Hero Content */}
        <div className="lg:col-span-7 space-y-6 text-left">
          {/* Channel Badge */}
          <a
            href={youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-300 text-xs font-bold tracking-wider backdrop-blur-md hover:bg-rose-500/25 transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4 text-rose-400 fill-rose-400" viewBox="0 0 24 24">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <span>
              CHANNEL: <strong className="text-white font-extrabold">{data.channelName}</strong>
            </span>
            <span className="ml-2 px-2 py-0.5 rounded-full bg-rose-500/20 text-[10px] font-black text-rose-300">
              Official
            </span>
          </a>

          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight sm:leading-none">
            {cleanPrefix || prefix}{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-rose-400 via-indigo-200 to-amber-300">
              {accent}
            </span>
          </h2>

          <p className="text-sm sm:text-base lg:text-lg text-slate-300 max-w-2xl mx-0 leading-relaxed">
            {data.description}
          </p>

          <div className="flex flex-row items-center justify-start gap-3.5 pt-2">
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-auto px-7 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 via-brand-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white font-bold text-sm sm:text-base shadow-lg shadow-rose-900/40 hover:shadow-brand-500/40 hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2 group"
            >
              <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              <span>{data.primaryCta.label}</span>
            </a>
            <Link
              href={data.secondaryCta.href}
              className="w-auto px-7 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700/80 text-slate-200 border border-slate-700 font-semibold text-sm sm:text-base hover:-translate-y-0.5 transition-all flex items-center justify-center space-x-2"
            >
              <Tv className="w-4 h-4 text-brand-300" />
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

        {/* Right Hero Premium YouTube Content Card */}
        <div className="lg:col-span-5">
          <div className="relative p-6 sm:p-8 rounded-3xl bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-xl space-y-5">
            {/* Header Row */}
            <div className="flex items-center justify-between">
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/25 text-rose-300 text-[11px] font-bold tracking-wider uppercase hover:bg-rose-500/20 transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-rose-500" viewBox="0 0 24 24">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                <span>{data.rightCard.badgeText}</span>
              </a>
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-semibold text-slate-400 hover:text-slate-200 flex items-center gap-1.5 transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                {data.rightCard.channelTag}
              </a>
            </div>

            {/* Large 16:9 Video/Poster Area */}
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="relative block w-full aspect-[16/9] rounded-2xl overflow-hidden border border-slate-700/60 bg-slate-950 group cursor-pointer shadow-lg shadow-black/50"
              title="Open TaiyariBook Official YouTube Channel"
            >
              <div className="absolute inset-0 bg-gradient-to-tr from-brand-950 via-slate-900 to-rose-950/40 flex flex-col justify-end p-3.5">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_30%,rgba(99,102,241,0.25),transparent_60%)]"></div>
                <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]"></div>

                {/* Center Play Beacon */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-xl group-hover:scale-110 group-hover:bg-rose-500 transition-all duration-300">
                    <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                  </div>
                </div>

                {/* Lower Inset Tag */}
                <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold text-slate-300 bg-slate-950/80 backdrop-blur-md px-3 py-1 rounded-xl border border-white/10">
                  <span className="text-amber-300 font-bold flex items-center gap-1">
                    {data.rightCard.subTag}
                  </span>
                  {data.rightCard.duration && (
                    <span className="text-slate-400 font-mono text-[10px]">{data.rightCard.duration}</span>
                  )}
                </div>
              </div>
            </a>

            {/* Video Typography Area */}
            <div className="space-y-1.5">
              <h2 className="text-lg sm:text-xl font-bold text-white leading-snug">
                {data.rightCard.videoTitle}
              </h2>
              <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                {data.rightCard.videoDescription}
              </p>
            </div>

            {/* Watch on YouTube CTA */}
            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-600 via-brand-600 to-indigo-600 hover:from-rose-500 hover:to-indigo-500 text-white font-bold text-sm text-center shadow-lg shadow-rose-900/30 transition-all flex items-center justify-center space-x-2 group"
            >
              <svg className="w-4 h-4 fill-white" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              <span>{data.rightCard.ctaLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 text-white/70 group-hover:translate-x-0.5 transition-transform" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

export default HeroSlideYouTube;
