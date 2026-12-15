'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileCheck,
  FileText,
  Flame,
  Lock,
  Newspaper,
  Percent,
  ShieldCheck,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Zap,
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

export type ComingSoonVariant = 'mock' | 'pyq' | 'topic' | 'quiz' | 'notes' | 'material' | 'news' | 'generic';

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
  /** Picks the preview mock-up. Worked out from the title when left out. */
  variant?: ComingSoonVariant;
}

function detectVariant(title: string): ComingSoonVariant {
  const t = title.toLowerCase();
  if (/mock|cbt|test series/.test(t)) return 'mock';
  if (/pyq|previous|shift/.test(t)) return 'pyq';
  if (/quiz/.test(t)) return 'quiz';
  if (/current affairs|news/.test(t)) return 'news';
  if (/revision|notes|capsule/.test(t)) return 'notes';
  if (/material|pdf|handbook|book/.test(t)) return 'material';
  if (/topic|practice|drill|subject|answer writing/.test(t)) return 'topic';
  return 'generic';
}

const VARIANT_META: Record<ComingSoonVariant, { label: string; accent: string; tile: string; icon: React.ElementType }> = {
  mock: { label: 'Mock tests', accent: 'text-indigo-300', tile: 'from-indigo-500 to-blue-600', icon: Timer },
  pyq: { label: 'Previous year papers', accent: 'text-emerald-300', tile: 'from-emerald-500 to-teal-600', icon: FileText },
  topic: { label: 'Topic practice', accent: 'text-sky-300', tile: 'from-sky-500 to-cyan-600', icon: Target },
  quiz: { label: 'Daily quiz', accent: 'text-amber-300', tile: 'from-amber-500 to-orange-600', icon: Zap },
  notes: { label: 'Revision notes', accent: 'text-violet-300', tile: 'from-violet-500 to-purple-600', icon: BookOpen },
  material: { label: 'Study material', accent: 'text-rose-300', tile: 'from-rose-500 to-pink-600', icon: Download },
  news: { label: 'Current affairs', accent: 'text-cyan-300', tile: 'from-cyan-500 to-blue-600', icon: Newspaper },
  generic: { label: 'New section', accent: 'text-saffron-300', tile: 'from-brand-500 to-indigo-600', icon: Sparkles },
};

/* ------------------------------------------------------------------ */
/* Preview mock-ups: a still picture of what the section will feel like */
/* ------------------------------------------------------------------ */

function PreviewFrame({ children, caption }: { children: React.ReactNode; caption: string }) {
  return (
    <div className="relative">
      <div className="absolute -inset-3 rounded-[28px] bg-white/10 blur-xl" aria-hidden />
      <div className="relative rounded-2xl bg-white text-slate-900 shadow-2xl shadow-black/30 ring-1 ring-white/20 overflow-hidden tb-float">
        {children}
      </div>
      <div className="relative mt-3 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-white/60">
        <Lock className="w-3 h-3" /> {caption}
      </div>
    </div>
  );
}

function MockPreview() {
  return (
    <PreviewFrame caption="Preview of the CBT test screen">
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900 text-white">
        <span className="text-xs font-bold">SSC CGL Tier 1 · Full mock 01</span>
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-500 text-[11px] font-bold"><Clock className="w-3 h-3" /> 42:18</span>
      </div>
      <div className="grid grid-cols-[1fr_96px]">
        <div className="p-4 space-y-3 border-r border-slate-100">
          <div className="text-[11px] font-semibold text-slate-400">Question 14 · Quantitative Aptitude</div>
          <p className="text-[13px] font-semibold leading-snug">A train 240 m long crosses a pole in 12 seconds. What is its speed in km/h?</p>
          {['64 km/h', '72 km/h', '68 km/h', '80 km/h'].map((o, i) => (
            <div key={o} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold ring-1 ${i === 1 ? 'bg-indigo-50 ring-indigo-300 text-indigo-900' : 'ring-slate-200 text-slate-700'}`}>
              <span className={`w-4 h-4 rounded-full border-2 ${i === 1 ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'}`} />
              {o}
            </div>
          ))}
        </div>
        <div className="p-2.5">
          <div className="text-[9px] font-bold uppercase text-slate-400 mb-1.5">Palette</div>
          <div className="grid grid-cols-4 gap-1">
            {Array.from({ length: 20 }).map((_, i) => (
              <span key={i} className={`h-4 rounded text-[8px] font-bold flex items-center justify-center ${i < 9 ? 'bg-emerald-500 text-white' : i === 9 || i === 12 ? 'bg-violet-500 text-white' : i === 13 ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-400'}`}>{i + 1}</span>
            ))}
          </div>
        </div>
      </div>
    </PreviewFrame>
  );
}

function PyqPreview() {
  return (
    <PreviewFrame caption="Preview of a verified shift question">
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold">SSC CGL 2024</span>
          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">Tier 1 · 9 Sep · Shift 2</span>
          <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600"><ShieldCheck className="w-3 h-3" /> Verified</span>
        </div>
        <p className="text-[13px] font-semibold leading-snug">Which Article of the Constitution provides for the Finance Commission?</p>
        <div className="grid grid-cols-2 gap-2">
          {['Article 270', 'Article 280', 'Article 275', 'Article 360'].map((o, i) => (
            <div key={o} className={`px-3 py-2 rounded-lg text-xs font-semibold ring-1 ${i === 1 ? 'bg-emerald-50 ring-emerald-300 text-emerald-800' : 'ring-slate-200 text-slate-700'}`}>{o}</div>
          ))}
        </div>
        <div className="p-3 rounded-lg bg-slate-50 text-[11px] text-slate-600 leading-relaxed">
          <span className="font-bold text-slate-800">Solution:</span> Article 280 sets up the Finance Commission every five years to recommend how taxes are shared.
        </div>
      </div>
    </PreviewFrame>
  );
}

function TopicPreview() {
  const rows = [
    { t: 'Percentage', n: 48, p: 80 },
    { t: 'Profit & loss', n: 36, p: 55 },
    { t: 'Time & work', n: 40, p: 30 },
    { t: 'Simplification', n: 60, p: 0 },
  ];
  return (
    <PreviewFrame caption="Preview of topic-wise drills">
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <span className="text-xs font-bold">Quantitative Aptitude</span>
        <span className="text-[11px] font-semibold text-slate-400">24 topics</span>
      </div>
      <div className="p-3 space-y-2">
        {rows.map((r) => (
          <div key={r.t} className="flex items-center gap-3 px-3 py-2.5 rounded-xl ring-1 ring-slate-100">
            <span className="w-8 h-8 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center"><Target className="w-4 h-4" /></span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between text-xs font-semibold"><span>{r.t}</span><span className="text-slate-400">{r.n} Qs</span></div>
              <div className="mt-1.5 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-sky-500" style={{ width: `${r.p}%` }} /></div>
            </div>
          </div>
        ))}
      </div>
    </PreviewFrame>
  );
}

function QuizPreview() {
  return (
    <PreviewFrame caption="Preview of the daily quiz">
      <div className="p-4 bg-gradient-to-br from-amber-50 to-white">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold">Today&apos;s quiz · 10 questions</span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-100 text-orange-700 text-[10px] font-bold"><Flame className="w-3 h-3" /> 6-day streak</span>
        </div>
        <div className="mt-3 flex gap-1">
          {Array.from({ length: 10 }).map((_, i) => (
            <span key={i} className={`flex-1 h-1.5 rounded-full ${i < 4 ? 'bg-amber-500' : 'bg-amber-100'}`} />
          ))}
        </div>
        <p className="mt-4 text-[13px] font-semibold leading-snug">Which state hosted the 38th National Games?</p>
        <div className="mt-3 space-y-2">
          {['Goa', 'Uttarakhand', 'Gujarat'].map((o, i) => (
            <div key={o} className={`px-3 py-2 rounded-lg text-xs font-semibold ring-1 ${i === 1 ? 'bg-emerald-50 ring-emerald-300 text-emerald-800' : 'bg-white ring-slate-200 text-slate-700'}`}>{o}</div>
          ))}
        </div>
        <div className="mt-3 flex items-center justify-between text-[11px] font-semibold text-slate-500">
          <span>Rank today: #128</span><span className="inline-flex items-center gap-1"><Trophy className="w-3 h-3 text-amber-500" /> Leaderboard</span>
        </div>
      </div>
    </PreviewFrame>
  );
}

function NotesPreview() {
  return (
    <PreviewFrame caption="Preview of a one-page revision note">
      <div className="px-4 py-3 bg-violet-50 border-b border-violet-100 flex items-center justify-between">
        <span className="text-xs font-bold text-violet-900">Polity · Fundamental Rights</span>
        <span className="text-[10px] font-bold text-violet-600">5 min read</span>
      </div>
      <div className="p-4 space-y-2.5">
        {[
          ['Art. 14', 'Equality before law'],
          ['Art. 19', 'Six freedoms of citizens'],
          ['Art. 21', 'Life and personal liberty'],
          ['Art. 32', 'Right to constitutional remedies'],
        ].map(([a, b]) => (
          <div key={a} className="flex items-start gap-2.5 text-xs">
            <span className="shrink-0 px-1.5 py-0.5 rounded bg-violet-100 text-violet-800 font-bold">{a}</span>
            <span className="font-medium text-slate-700">{b}</span>
          </div>
        ))}
        <div className="mt-1 p-2.5 rounded-lg bg-amber-50 ring-1 ring-amber-100 text-[11px] text-amber-900">
          <span className="font-bold">Exam tip:</span> Art. 32 is called the heart and soul of the Constitution.
        </div>
      </div>
    </PreviewFrame>
  );
}

function MaterialPreview() {
  const items = [
    { t: 'Maths formula handbook', m: '48 pages · PDF' },
    { t: 'Static GK capsule 2027', m: '62 pages · PDF' },
    { t: 'English vocab list', m: '1,200 words · PDF' },
  ];
  return (
    <PreviewFrame caption="Preview of the PDF library">
      <div className="p-3 space-y-2">
        {items.map((it) => (
          <div key={it.t} className="flex items-center gap-3 px-3 py-2.5 rounded-xl ring-1 ring-slate-100">
            <span className="w-9 h-11 rounded-md bg-gradient-to-b from-rose-500 to-pink-600 text-white text-[9px] font-black flex items-end justify-center pb-1">PDF</span>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">{it.t}</div>
              <div className="text-[11px] text-slate-400">{it.m}</div>
            </div>
            <span className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center"><Download className="w-3.5 h-3.5" /></span>
          </div>
        ))}
      </div>
    </PreviewFrame>
  );
}

function NewsPreview() {
  return (
    <PreviewFrame caption="Preview of daily current affairs">
      <div className="p-3 space-y-2">
        {[
          ['Economy', 'RBI keeps repo rate unchanged at its December review'],
          ['Sports', 'India wins the Hockey Asia Cup final'],
          ['Schemes', 'New PM scheme for rooftop solar launched'],
        ].map(([tag, head]) => (
          <div key={head} className="px-3 py-2.5 rounded-xl ring-1 ring-slate-100">
            <span className="px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-700 text-[10px] font-bold">{tag}</span>
            <p className="mt-1.5 text-xs font-semibold leading-snug">{head}</p>
          </div>
        ))}
      </div>
    </PreviewFrame>
  );
}

function VariantPreview({ variant }: { variant: ComingSoonVariant }) {
  switch (variant) {
    case 'mock': return <MockPreview />;
    case 'pyq': return <PyqPreview />;
    case 'topic': return <TopicPreview />;
    case 'quiz': return <QuizPreview />;
    case 'notes': return <NotesPreview />;
    case 'material': return <MaterialPreview />;
    case 'news': return <NewsPreview />;
    default: return <PyqPreview />;
  }
}

const LIVE_NOW = [
  { href: '/live-forms', label: 'Live forms', note: 'Open govt forms, dates and fees', icon: FileCheck, tile: 'from-rose-500 to-red-600' },
  { href: '/results', label: 'Results & cut-offs', note: 'Latest declared results', icon: Trophy, tile: 'from-amber-500 to-orange-600' },
  { href: '/age-calculator', label: 'Age calculator', note: 'Check age on the cut-off date', icon: Calculator, tile: 'from-sky-500 to-blue-600' },
  { href: '/cgpa-calculator', label: 'CGPA calculator', note: 'Convert CGPA to percentage', icon: Percent, tile: 'from-emerald-500 to-teal-600' },
];

const BUILD_STEPS = ['Exam pattern mapped', 'Questions written', 'Expert review', 'Launch'];

export const SectionComingSoon: React.FC<SectionComingSoonProps> = ({
  title,
  badge = 'Coming soon',
  subtitle = 'High-quality exam content is being prepared. Stay tuned.',
  description,
  plannedFeatures,
  isEmbedded = false,
  backUrl,
  backText,
  variant,
}) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const v = variant || detectVariant(title);
  const meta = VARIANT_META[v];
  const MetaIcon = meta.icon;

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
    { icon: BookOpen, title: 'Mapped to the official syllabus', description: 'Every item follows the latest exam pattern and notification.' },
    { icon: Award, title: 'Step-by-step solutions', description: 'Clear explanations with short tricks, in English and Hindi.' },
    { icon: Clock, title: 'Real exam timing', description: 'Timed practice with marking that matches the actual CBT.' },
  ];
  const features = plannedFeatures && plannedFeatures.length > 0 ? plannedFeatures : defaultFeatures;

  const notifyForm = subscribed ? (
    <div className="py-3 px-4 rounded-2xl bg-emerald-500/15 ring-1 ring-emerald-300/40 text-emerald-100 font-semibold text-sm flex items-center gap-2">
      <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
      You&apos;re on the list. We&apos;ll tell you the day it goes live.
    </div>
  ) : (
    <form onSubmit={handleNotifySubmit} className="flex gap-1.5 p-1.5 rounded-2xl bg-white shadow-xl shadow-black/20">
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Your email for the launch alert"
        required
        aria-label="Email address"
        className="flex-1 min-w-0 px-3 py-2.5 text-sm rounded-xl focus:outline-none text-slate-800 placeholder-slate-400"
      />
      <button
        type="submit"
        disabled={submitting}
        className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-indigo-600 text-white font-bold text-sm active:scale-[0.98] disabled:opacity-70"
      >
        <Bell className="w-4 h-4" />
        <span className="hidden sm:inline">{submitting ? 'Adding…' : 'Notify me'}</span>
        <span className="sm:hidden">{submitting ? '…' : 'Notify'}</span>
      </button>
    </form>
  );

  const hero = (
    <section className={`relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white ${isEmbedded ? 'rounded-2xl sm:rounded-3xl' : ''}`}>
      <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 w-80 h-80 rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl tb-drift" />
      <div className={`relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 ${isEmbedded ? 'py-6 sm:py-8' : 'py-8 sm:py-14'} grid lg:grid-cols-[1.1fr_0.9fr] gap-8 lg:gap-12 items-center`}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gradient-to-br ${meta.tile} text-white text-[11px] font-bold shadow-sm`}>
              <MetaIcon className="w-3.5 h-3.5" /> {meta.label}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 ring-1 ring-white/15 text-[11px] font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-saffron-300 animate-pulse" /> {badge}
            </span>
          </div>
          {isEmbedded ? (
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">{title}</h2>
          ) : (
            <h1 className="font-display text-[28px] sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.1]">{title}</h1>
          )}
          <p className="text-sm sm:text-base text-white/75 max-w-xl">{subtitle}</p>
          {description && <p className="hidden sm:block text-sm text-white/55 max-w-xl leading-relaxed">{description}</p>}

          {/* Build progress */}
          <ol className="flex items-center gap-1.5 sm:gap-2 pt-1 max-w-xl">
            {BUILD_STEPS.map((step, i) => (
              <li key={step} className="flex-1 min-w-0">
                <div className={`h-1.5 rounded-full ${i < 2 ? 'bg-saffron-300' : i === 2 ? 'bg-gradient-to-r from-saffron-300 to-white/20' : 'bg-white/15'}`} />
                <div className={`mt-1.5 text-[10px] sm:text-[11px] font-semibold truncate ${i < 3 ? 'text-white/80' : 'text-white/40'}`}>{step}</div>
              </li>
            ))}
          </ol>

          <div className="max-w-md pt-1">{notifyForm}</div>
          <p className="text-[11px] text-white/45">One email on launch day. No spam.</p>
        </div>

        <div className="max-w-md w-full mx-auto lg:mx-0">
          <VariantPreview variant={v} />
        </div>
      </div>
    </section>
  );

  const body = (
    <div className={`${isEmbedded ? 'pt-5' : 'max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12'} space-y-8 sm:space-y-10`}>
      {/* What's coming */}
      <section>
        <div className="flex items-end justify-between gap-3 mb-4">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-brand-600">What you&apos;ll get</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">Built for real exam practice</h2>
          </div>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 sm:gap-4">
          {features.map((feat, idx) => {
            const Icon = typeof feat.icon === 'string' ? ICON_MAP[feat.icon] || Sparkles : feat.icon || Sparkles;
            return (
              <div key={idx} className="group p-5 rounded-2xl bg-white ring-1 ring-slate-200/80 hover:ring-brand-200 hover:shadow-lg hover:shadow-brand-500/10 transition-all">
                <span className={`w-10 h-10 rounded-xl bg-gradient-to-br ${meta.tile} text-white flex items-center justify-center shadow-sm`}>
                  <Icon className="w-5 h-5" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-slate-900">{feat.title}</h3>
                <p className="mt-1 text-[13px] text-slate-500 leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Use these now */}
      <section>
        <div className="mb-4">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Live today</div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">Use these while you wait</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {LIVE_NOW.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="group p-4 rounded-2xl bg-white ring-1 ring-slate-200/80 hover:ring-brand-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5 transition-all">
                <span className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.tile} text-white flex items-center justify-center shadow-sm`}>
                  <Icon className="w-5 h-5" />
                </span>
                <div className="mt-3 flex items-center gap-1 text-sm font-bold text-slate-900">
                  {item.label}
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all" />
                </div>
                <div className="text-xs text-slate-500 mt-0.5">{item.note}</div>
              </Link>
            );
          })}
        </div>
        {backUrl && (
          <Link href={backUrl} className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-brand-700 hover:text-brand-800">
            {backText || 'Go back'} <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </section>
    </div>
  );

  if (isEmbedded) {
    return (
      <div className="py-4">
        {hero}
        {body}
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-slate-50">
      {hero}
      {body}
    </div>
  );
};

export default SectionComingSoon;
