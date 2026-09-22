'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Bell,
  CheckCircle2,
  ArrowRight,
  FileCheck,
  ShieldCheck,
  Clock,
  BookOpen,
  Award,
  Calendar,
  Zap,
  Download
} from 'lucide-react';

const ICON_MAP: Record<string, React.ElementType> = {
  book: BookOpen,
  zap: Zap,
  download: Download,
  clock: Clock,
  award: Award,
  sparkles: Sparkles,
  shield: ShieldCheck,
  calendar: Calendar,
  check: CheckCircle2,
  file: FileCheck,
};

export interface SectionComingSoonProps {
  title: string;
  badge?: string;
  subtitle?: string;
  description?: string;
  plannedFeatures?: {
    icon?: string | React.ElementType;
    title: string;
    description: string;
  }[];
  category?: string;
  isEmbedded?: boolean;
  backUrl?: string;
  backText?: string;
}

export const SectionComingSoon: React.FC<SectionComingSoonProps> = ({
  title,
  badge = 'COMING SOON',
  subtitle = 'High-quality exam content is being prepared. Stay tuned.',
  description,
  plannedFeatures,
  category,
  isEmbedded = false,
  backUrl,
  backText,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;

    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubscribed(true);
      if (typeof window !== 'undefined') {
        try {
          const stored = JSON.parse(localStorage.getItem('tb_notify_sections') || '[]');
          if (!stored.includes(title)) {
            stored.push(title);
            localStorage.setItem('tb_notify_sections', JSON.stringify(stored));
          }
        } catch (_) {}
      }
    }, 350);
  };

  const defaultFeatures = [
    {
      icon: BookOpen,
      title: 'Verified Official Syllabus Mapping',
      description: 'Curated by subject experts strictly according to current examination guidelines.',
    },
    {
      icon: Award,
      title: 'Detailed Step-by-Step Solutions',
      description: 'Comprehensive explanations, short tricks, and bilingual clarity for rapid revision.',
    },
    {
      icon: Clock,
      title: 'Exam-Realistic Simulation',
      description: 'Timed sectional drills and accurate score evaluation mirroring real CBT test patterns.',
    },
  ];

  const featuresToDisplay = plannedFeatures && plannedFeatures.length > 0 ? plannedFeatures : defaultFeatures;

  const content = (
    <div className={`space-y-8 sm:space-y-10 ${isEmbedded ? 'py-6' : 'py-12 sm:py-16'}`}>
      {/* 1. Header Card */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-b from-white via-slate-50/80 to-slate-100/50 border border-slate-200/90 p-6 sm:p-10 text-center shadow-xs">
        <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] pointer-events-none" />

        <div className="relative max-w-2xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-black tracking-wider uppercase shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
            <span>{badge}</span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            {title}
          </h1>

          <p className="text-sm sm:text-base font-semibold text-slate-700 leading-relaxed">
            {subtitle}
          </p>

          {description && (
            <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto leading-relaxed">
              {description}
            </p>
          )}

          {/* Email Notification Form */}
          <div className="pt-2 max-w-md mx-auto">
            {subscribed ? (
              <div className="py-2.5 px-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>We will notify you immediately when this content is released!</span>
              </div>
            ) : (
              <form onSubmit={handleNotifySubmit} className="flex flex-col sm:flex-row gap-2 bg-white p-2 rounded-2xl border border-slate-200 shadow-xs">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email for launch updates..."
                  required
                  className="flex-1 px-3.5 py-2 text-xs sm:text-sm rounded-xl border-0 focus:outline-none focus:ring-2 focus:ring-brand-500/20 text-slate-800 placeholder-slate-400"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-black text-xs shadow-sm transition-all shrink-0 active:scale-[0.98] disabled:opacity-70"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Subscribing...' : 'Get Notified'}</span>
                </button>
              </form>
            )}
            <p className="text-[11px] text-slate-400 mt-2">
              Instant notification on release. Zero spam.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Features Being Prepared */}
      <div className="max-w-4xl mx-auto space-y-4">
        <div className="text-center space-y-1">
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-400">
            What is being prepared
          </h2>
          <p className="text-sm font-bold text-slate-800">
            Academic curation & rigorous quality review in progress
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {featuresToDisplay.map((feat, idx) => {
            const Icon = typeof feat.icon === 'string'
              ? (ICON_MAP[feat.icon] || Sparkles)
              : (feat.icon || Sparkles);
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-2.5 text-left"
              >
                <div className="w-9 h-9 rounded-xl bg-brand-50 text-brand-600 border border-brand-100 flex items-center justify-center">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-black text-slate-900">{feat.title}</h3>
                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
                    {feat.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Hero CTA to Live Government Forms (The Live Feature) */}
      <div className="max-w-4xl mx-auto">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-rose-900 via-brand-900 to-indigo-950 p-6 sm:p-8 text-white shadow-md">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 text-center sm:text-left">
            <div className="space-y-1.5 max-w-lg">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-300 text-[10px] font-black uppercase tracking-wider">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-pulse" />
                <span>Fully Live & Available Now</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black">
                Live Government Application Forms Tracker
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Track active recruitments across Central and State government, check precise age and educational eligibility, monitor closing deadlines, and get official application links.
              </p>
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row gap-2.5">
              <Link
                href="/live-forms"
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black text-xs sm:text-sm shadow-md transition-all active:scale-[0.98]"
              >
                <FileCheck className="w-4 h-4" />
                <span>Explore Live Forms</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {backUrl && (
                <Link
                  href={backUrl}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs sm:text-sm transition-all"
                >
                  <span>{backText || 'Go Back'}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (isEmbedded) {
    return content;
  }

  return (
    <div className="min-h-[70vh] bg-slate-50/50 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {content}
      </div>
    </div>
  );
};

export default SectionComingSoon;
