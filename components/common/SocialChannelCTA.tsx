'use client';

import React from 'react';
import { ExternalLink, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { getTelegramUrl, getWhatsAppChannelUrl } from '@/lib/config/socialChannels';

export interface SocialChannelCTAProps {
  channel: 'telegram' | 'whatsapp';
  title?: string;
  description?: string;
  url?: string;
  buttonText?: string;
  variant?: 'compact' | 'full' | 'sidebar';
  className?: string;
}

export function SocialChannelCTA({
  channel,
  title,
  description,
  url,
  buttonText,
  variant = 'compact',
  className = '',
}: SocialChannelCTAProps) {
  const isTelegram = channel === 'telegram';
  const targetUrl = isTelegram ? getTelegramUrl(url) : getWhatsAppChannelUrl(url);

  // If no URL is configured for this channel (e.g. Telegram currently inactive), do not render
  if (!targetUrl) {
    return null;
  }

  const defaultTitle = isTelegram
    ? 'Get Instant Alerts on Telegram'
    : 'Join TaiyariBook on WhatsApp';

  const defaultDescription = isTelegram
    ? 'Never miss application deadlines, admit card releases, or official answer keys.'
    : 'Direct notifications for new recruitment notices and exam updates.';

  const defaultButton = isTelegram ? 'Join Telegram Channel' : 'Join WhatsApp Channel';

  const finalTitle = title || defaultTitle;
  const finalDescription = description || defaultDescription;
  const finalButtonText = buttonText || defaultButton;

  // Telegram color schemes: soft blue gradient & accents
  // WhatsApp color schemes: vibrant emerald green gradient & accents
  if (variant === 'compact') {
    return (
      <a
        href={targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${finalButtonText}: ${finalTitle}`}
        className={`group flex items-center justify-between p-3 rounded-2xl border transition-all shadow-2xs hover:shadow-xs active:scale-[0.99] min-w-0 ${
          isTelegram
            ? 'bg-sky-50/80 hover:bg-sky-100/90 border-sky-200/90 text-sky-950'
            : 'bg-emerald-50/80 hover:bg-emerald-100/90 border-emerald-200/90 text-emerald-950'
        } ${className}`}
      >
        <div className="flex items-center space-x-2.5 min-w-0 flex-1">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-2xs text-white ${
              isTelegram ? 'bg-sky-500' : 'bg-emerald-600'
            }`}
          >
            {isTelegram ? <Send className="w-4 h-4 ml-0.5" /> : <MessageCircle className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <span className="text-xs font-black block truncate leading-tight">
              {finalTitle}
            </span>
            <span
              className={`text-[10px] block truncate font-medium ${
                isTelegram ? 'text-sky-700' : 'text-emerald-700'
              }`}
            >
              {finalDescription}
            </span>
          </div>
        </div>

        <span
          className={`shrink-0 ml-2 inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl text-[11px] font-black text-white shadow-2xs transition-transform group-hover:translate-x-0.5 ${
            isTelegram ? 'bg-sky-600 group-hover:bg-sky-700' : 'bg-emerald-600 group-hover:bg-emerald-700'
          }`}
        >
          <span>Join</span>
          <ExternalLink className="w-3 h-3" />
        </span>
      </a>
    );
  }

  // Sidebar variant: Perfect for stacking inside sidebar columns
  if (variant === 'sidebar') {
    return (
      <div
        className={`p-4 rounded-2xl border transition-all space-y-3 shadow-2xs min-w-0 ${
          isTelegram
            ? 'bg-gradient-to-br from-sky-50 via-white to-sky-50/40 border-sky-200/90 text-sky-950'
            : 'bg-gradient-to-br from-emerald-50 via-white to-emerald-50/40 border-emerald-200/90 text-emerald-950'
        } ${className}`}
      >
        <div className="flex items-start space-x-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-2xs text-white ${
              isTelegram ? 'bg-sky-500' : 'bg-emerald-600'
            }`}
          >
            {isTelegram ? <Send className="w-4 h-4 ml-0.5" /> : <MessageCircle className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-xs font-black text-slate-900 leading-snug">
                {finalTitle}
              </span>
              <span
                className={`text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-md ${
                  isTelegram ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                Free
              </span>
            </div>
            <p className="text-[11px] text-slate-600 leading-normal pt-0.5">
              {finalDescription}
            </p>
          </div>
        </div>

        <a
          href={targetUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={finalButtonText}
          className={`w-full min-h-[40px] px-3 py-2 rounded-xl text-white font-black text-xs shadow-2xs flex items-center justify-center space-x-1.5 transition-all active:scale-[0.98] ${
            isTelegram
              ? 'bg-sky-600 hover:bg-sky-700 shadow-sky-600/20'
              : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
          }`}
        >
          {isTelegram ? <Send className="w-3.5 h-3.5" /> : <MessageCircle className="w-3.5 h-3.5" />}
          <span>{finalButtonText}</span>
          <ExternalLink className="w-3 h-3 ml-0.5 opacity-80" />
        </a>
      </div>
    );
  }

  // Full / Banner variant
  return (
    <div
      className={`p-5 sm:p-6 rounded-3xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm min-w-0 ${
        isTelegram
          ? 'bg-gradient-to-r from-sky-900 via-sky-800 to-indigo-950 text-white border-sky-800/80'
          : 'bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-950 text-white border-emerald-800/80'
      } ${className}`}
    >
      <div className="flex items-start sm:items-center space-x-3.5 min-w-0">
        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-md ${
            isTelegram ? 'bg-sky-500 text-white' : 'bg-emerald-500 text-white'
          }`}
        >
          {isTelegram ? <Send className="w-6 h-6 ml-0.5" /> : <MessageCircle className="w-6 h-6" />}
        </div>
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center space-x-2">
            <h4 className="text-sm sm:text-base font-black tracking-tight truncate">
              {finalTitle}
            </h4>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-bold uppercase bg-white/10 px-2 py-0.5 rounded-full border border-white/15">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              Verified Community
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed max-w-xl">
            {finalDescription}
          </p>
        </div>
      </div>

      <a
        href={targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={finalButtonText}
        className={`w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl font-black text-xs flex items-center justify-center space-x-2 transition-all shadow-md active:scale-[0.98] shrink-0 text-white ${
          isTelegram
            ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-sky-500/20'
            : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-emerald-500/20'
        }`}
      >
        <span>{finalButtonText}</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
}

export interface DirectExamAlertsProps {
  className?: string;
  telegramUrl?: string | null;
  whatsAppUrl?: string | null;
  title?: string;
}

/**
 * Compact exam alerts CTA.
 * Dynamically renders WhatsApp channel CTA (and Telegram if configured).
 * When Telegram is inactive/null, displays a clean, balanced single WhatsApp CTA.
 */
export function DirectExamAlerts({
  className = '',
  telegramUrl,
  whatsAppUrl,
  title = 'Direct Exam Alerts',
}: DirectExamAlertsProps) {
  const tUrl = getTelegramUrl(telegramUrl);
  const wUrl = getWhatsAppChannelUrl(whatsAppUrl);

  // If neither channel has an active URL, render nothing
  if (!tUrl && !wUrl) {
    return null;
  }

  // Future case: When both Telegram and WhatsApp are active
  if (tUrl && wUrl) {
    return (
      <div className={`p-3 sm:p-3.5 bg-slate-50/90 rounded-2xl border border-slate-200/80 space-y-2 min-w-0 ${className}`}>
        <div className="flex items-center justify-between px-0.5 min-w-0">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 truncate">
            {title}
          </span>
          <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1 shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Official & Free
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <a
            href={tUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Join Telegram Channel for official exam alerts"
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#229ED9] hover:bg-[#1e8cc1] active:scale-[0.98] text-white font-bold text-xs shadow-2xs transition-all min-w-0"
          >
            <Send className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Telegram</span>
            <span className="text-[10px] font-medium opacity-90 shrink-0">Join →</span>
          </a>

          <a
            href={wUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Join WhatsApp Channel for official exam alerts"
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] active:scale-[0.98] text-white font-bold text-xs shadow-2xs transition-all min-w-0"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">WhatsApp</span>
            <span className="text-[10px] font-medium opacity-90 shrink-0">Join →</span>
          </a>
        </div>
      </div>
    );
  }

  // Active WhatsApp-only layout (or Telegram-only layout)
  const activeUrl = wUrl || tUrl!;
  const isWhatsApp = Boolean(wUrl);

  return (
    <div className={`p-3 sm:p-3.5 bg-slate-50/90 rounded-2xl border border-slate-200/80 space-y-2 min-w-0 ${className}`}>
      {/* Header: Title + Status */}
      <div className="flex items-center justify-between px-0.5 min-w-0">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 truncate">
          {title}
        </span>
        <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Official & Free
        </span>
      </div>

      {/* Single Compact CTA Card */}
      <a
        href={activeUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={isWhatsApp ? 'Join our WhatsApp Channel for official exam alerts' : 'Join Telegram Channel for official exam alerts'}
        className="group flex items-center justify-between gap-3 p-2.5 sm:p-3 rounded-xl bg-white hover:bg-emerald-50/40 border border-slate-200/90 hover:border-emerald-300 shadow-2xs hover:shadow-xs transition-all active:scale-[0.99] min-w-0"
      >
        <div className="flex items-center space-x-2.5 min-w-0 flex-1">
          <div className="w-8 h-8 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-2xs">
            {isWhatsApp ? <MessageCircle className="w-4 h-4" /> : <Send className="w-4 h-4 ml-0.5" />}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-slate-900 leading-tight truncate">
                {isWhatsApp ? 'Join our WhatsApp Channel' : 'Join our Telegram Channel'}
              </span>
              <span className="hidden sm:inline-flex text-[9px] font-black uppercase tracking-wider px-1.5 py-0.2 rounded-md bg-emerald-100 text-emerald-800 shrink-0">
                Official
              </span>
            </div>
            <p className="text-[10px] text-slate-500 font-medium truncate">
              Instant recruitment & deadline notifications
            </p>
          </div>
        </div>

        {/* Compact Button on Desktop / Responsive on Mobile */}
        <span className="inline-flex items-center gap-1.5 py-1.5 px-3 rounded-xl bg-[#25D366] group-hover:bg-[#20ba5a] text-white font-bold text-xs shadow-2xs transition-all shrink-0 ml-auto">
          <span>WhatsApp</span>
          <span className="text-[11px] opacity-90">Join →</span>
        </span>
      </a>
    </div>
  );
}
