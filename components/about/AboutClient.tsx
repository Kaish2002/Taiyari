'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  BookOpen,
  Bookmark,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  FileCheck,
  FileText,
  Flag,
  GraduationCap,
  Heart,
  Instagram,
  Landmark,
  Newspaper,
  PenLine,
  Quote,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Stethoscope,
  Target,
  Timer,
  Train,
  X,
  Youtube,
} from 'lucide-react';

const STATS = [
  { value: '50+', label: 'Exams covered' },
  { value: '15K+', label: 'Verified questions' },
  { value: '100+', label: 'Practice tests' },
  { value: '₹0', label: 'To start preparing' },
];

const BEFORE = [
  'PYQ PDFs scattered across Telegram groups',
  'Answer keys that don’t match the official one',
  'Pop-ups and ads in the middle of a test',
  'Missing a form because the last date was buried',
];

const AFTER = [
  'Shift-wise PYQs organised by exam and year',
  'Answers matched with the official key, with explanations',
  'A clean CBT screen with a timer and question palette',
  'Live forms with start date, last date and fee upfront',
];

const PROCESS = [
  { icon: Search, title: 'Official source first', desc: 'Questions are taken from the official paper or memory-based papers from the same shift.' },
  { icon: BadgeCheck, title: 'Answer key matched', desc: 'Every answer is checked against the official final key where one is published.' },
  { icon: PenLine, title: 'Clear explanation', desc: 'A short, step-by-step solution is written so you learn the method, not just the option.' },
  { icon: Flag, title: 'Fixed when reported', desc: 'Spot a mistake? Report it and it is reviewed and corrected on the page.' },
];

const EXAMS = [
  { icon: FileText, name: 'SSC', sub: 'CGL, CHSL, MTS, GD', href: '/exams/ssc', tone: 'from-indigo-500 to-blue-600' },
  { icon: Landmark, name: 'UPSC', sub: 'CSE, CDS, NDA', href: '/exams/upsc', tone: 'from-amber-500 to-orange-600' },
  { icon: Stethoscope, name: 'NEET', sub: 'NEET UG', href: '/exams/neet', tone: 'from-emerald-500 to-teal-600' },
  { icon: GraduationCap, name: 'CUET', sub: 'CUET UG', href: '/exams/cuet', tone: 'from-violet-500 to-purple-600' },
  { icon: Train, name: 'Railways', sub: 'NTPC, Group D, ALP', href: '/exams', tone: 'from-rose-500 to-red-600' },
  { icon: BarChart3, name: 'Banking', sub: 'IBPS PO, Clerk, SBI', href: '/exams', tone: 'from-sky-500 to-cyan-600' },
];

const VALUES = [
  { icon: ShieldCheck, title: 'Accuracy over volume', desc: 'Fewer questions that are right beat thousands that are wrong.', tone: 'bg-emerald-50 text-emerald-600 ring-emerald-100' },
  { icon: Target, title: 'No clutter', desc: 'No pop-ups during practice. The screen is for the question.', tone: 'bg-rose-50 text-rose-600 ring-rose-100' },
  { icon: Heart, title: 'Free to start', desc: 'Core practice and updates are free, so money is never the blocker.', tone: 'bg-amber-50 text-amber-600 ring-amber-100' },
  { icon: Smartphone, title: 'Built for your phone', desc: 'Most aspirants study on mobile, so every page is designed for it first.', tone: 'bg-indigo-50 text-indigo-600 ring-indigo-100' },
];

export function AboutClient() {
  return (
    <div className="bg-slate-50 pb-10 sm:pb-16">
      {/* 1. HERO */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 w-[28rem] h-[28rem] rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl tb-drift" />
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />

        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-10 sm:pt-16 sm:pb-14 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 ring-1 ring-white/15 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-saffron-300" /> About TaiyariBook
            </span>
            <h1 className="mt-4 font-display text-[30px] sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.08]">
              One honest place to <span className="text-saffron-300">prepare for sarkari exams</span>
            </h1>
            <p className="mt-4 text-sm sm:text-lg text-white/75 max-w-xl leading-relaxed">
              Verified previous year questions, real CBT practice, daily current affairs and every live government form, without the noise.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/exams" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-saffron-400 hover:bg-saffron-300 text-brand-950 font-bold text-sm shadow-lg shadow-saffron-500/20 transition-colors">
                Explore exams <ArrowRight className="w-4 h-4" />
              </Link>
              <Link href="/live-forms" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 ring-1 ring-white/20 text-white font-bold text-sm transition-colors">
                See live forms
              </Link>
            </div>
          </div>

          {/* Product collage */}
          <div className="relative h-[345px] sm:h-[340px]">
            <div className="absolute left-0 right-8 sm:right-12 top-0 rounded-2xl bg-white text-slate-900 p-4 sm:p-5 shadow-2xl shadow-black/30 tb-float">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span className="text-slate-500">SSC CGL 2025 · Tier 1 · Shift 2</span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
                  <BadgeCheck className="w-3 h-3" /> Verified
                </span>
              </div>
              <p className="mt-3 text-sm font-semibold leading-snug">If 3x + 5 = 20, what is the value of 2x − 1?</p>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-medium">
                {['7', '9', '11', '10'].map((o, i) => (
                  <span key={o} className={`px-3 py-2 rounded-lg ring-1 ${i === 1 ? 'bg-emerald-50 ring-emerald-300 text-emerald-800' : 'ring-slate-200 text-slate-600'}`}>
                    {String.fromCharCode(65 + i)}. {o}
                  </span>
                ))}
              </div>
            </div>
            <div className="absolute right-0 bottom-11 sm:bottom-6 w-[62%] rounded-2xl bg-white text-slate-900 p-4 shadow-2xl shadow-black/30 tb-float" style={{ animationDelay: '1.2s' }}>
              <div className="flex items-center gap-2">
                <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center"><CalendarClock className="w-4 h-4" /></span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-rose-600 uppercase tracking-wide">Live form</p>
                  <p className="text-xs font-bold truncate">RRB NTPC 2026</p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-lg bg-slate-50 px-2 py-1.5"><span className="block text-slate-400">Last date</span><span className="font-bold">20 Jan</span></div>
                <div className="rounded-lg bg-slate-50 px-2 py-1.5"><span className="block text-slate-400">Fee</span><span className="font-bold">₹500</span></div>
              </div>
            </div>
            <div className="absolute left-2 bottom-0 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-brand-950/80 ring-1 ring-white/15 backdrop-blur text-xs font-semibold shadow-xl">
              <Timer className="w-4 h-4 text-saffron-300" /> CBT timer 59:42
            </div>
          </div>
        </div>

        {/* Stats strip */}
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pb-10 sm:pb-14">
          <div className="grid grid-cols-2 md:grid-cols-4 rounded-2xl bg-white/[0.06] ring-1 ring-white/10 backdrop-blur divide-x divide-y md:divide-y-0 divide-white/10 overflow-hidden">
            {STATS.map((s) => (
              <div key={s.label} className="px-5 py-4 sm:py-5">
                <span className="font-display text-2xl sm:text-3xl font-extrabold block">{s.value}</span>
                <span className="text-xs text-white/60 font-medium">{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16 sm:space-y-24 pt-14 sm:pt-20">
        {/* 2. PROBLEM vs SOLUTION */}
        <section>
          <SectionHead eyebrow="Why we built it" title="Preparing shouldn’t mean hunting for the right material" />
          <div className="mt-8 grid md:grid-cols-2 gap-4 sm:gap-5">
            <div className="rounded-3xl bg-white ring-1 ring-slate-200 p-6 sm:p-7">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">The usual way</p>
              <ul className="mt-4 space-y-3">
                {BEFORE.map((b) => (
                  <li key={b} className="flex gap-3 text-sm text-slate-600">
                    <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center"><X className="w-3 h-3" /></span>
                    {b}
                  </li>
                ))}
              </ul>
            </div>
            <div className="relative rounded-3xl bg-gradient-to-br from-brand-600 to-indigo-700 text-white p-6 sm:p-7 shadow-xl shadow-brand-600/20 overflow-hidden">
              <div aria-hidden className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-saffron-400/20 blur-2xl" />
              <p className="relative text-xs font-bold uppercase tracking-wider text-saffron-300">With TaiyariBook</p>
              <ul className="relative mt-4 space-y-3">
                {AFTER.map((a) => (
                  <li key={a} className="flex gap-3 text-sm text-white/90">
                    <span className="mt-0.5 w-5 h-5 shrink-0 rounded-full bg-emerald-400 text-emerald-950 flex items-center justify-center"><Check className="w-3 h-3" strokeWidth={3} /></span>
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 3. MISSION */}
        <section className="relative rounded-3xl bg-white ring-1 ring-slate-200 px-6 py-10 sm:px-14 sm:py-14 text-center overflow-hidden">
          <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-saffron-400 via-rose-400 to-brand-500" />
          <Quote className="w-10 h-10 mx-auto text-saffron-400" />
          <p className="mt-4 font-display text-xl sm:text-3xl font-extrabold text-slate-900 leading-snug max-w-3xl mx-auto">
            Every aspirant, from a small town or a big city, should get the same <span className="text-brand-600">accurate, exam-ready practice</span> for free.
          </p>
          <p className="mt-4 text-sm text-slate-500">Our mission</p>
        </section>

        {/* 4. WHAT YOU GET (bento) */}
        <section>
          <SectionHead eyebrow="What you get" title="Everything for your exam in one place" />
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-5">
            <Link href="/pyqs" className="group col-span-2 lg:row-span-2 rounded-3xl bg-gradient-to-br from-indigo-50 via-white to-white ring-1 ring-indigo-100 p-6 sm:p-8 flex flex-col hover:shadow-xl hover:ring-indigo-200 transition-all">
              <IconTile icon={FileText} tone="from-indigo-500 to-blue-600" />
              <h3 className="mt-4 font-display text-xl sm:text-2xl font-extrabold text-slate-900">Verified shift-wise PYQs</h3>
              <p className="mt-2 text-sm text-slate-600 max-w-md">Practise the exact questions asked in each shift, with the official answer and a clear explanation.</p>
              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3 max-w-md">
                {[['Shift 1', '100 Qs'], ['Shift 2', '100 Qs'], ['Shift 3', '100 Qs']].map(([s, q]) => (
                  <div key={s} className="rounded-xl bg-white ring-1 ring-slate-200 px-3 py-2.5">
                    <span className="block text-[11px] text-slate-400 font-semibold">{s}</span>
                    <span className="text-sm font-bold text-slate-900">{q}</span>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {['Quant', 'Reasoning', 'English', 'General Awareness', 'Biology', 'Polity'].map((t) => (
                  <span key={t} className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold ring-1 ring-indigo-100">{t}</span>
                ))}
              </div>
              <span className="mt-auto pt-6 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 group-hover:gap-2.5 transition-all">Start practising <ArrowRight className="w-4 h-4" /></span>
            </Link>
            <FeatureCard href="/mock-tests" icon={Clock} tone="from-amber-500 to-orange-600" title="Real CBT mock tests" desc="Same screen, timer, palette and marking as the actual exam." />
            <FeatureCard href="/live-forms" icon={FileCheck} tone="from-rose-500 to-red-600" title="Live government forms" desc="Dates, fees, eligibility and the official apply link." />
            <FeatureCard href="/current-affairs" icon={Newspaper} tone="from-violet-500 to-purple-600" title="Daily current affairs" desc="Short daily updates with a quiz to lock them in." />
            <FeatureCard href="/results" icon={BarChart3} tone="from-emerald-500 to-teal-600" title="Results & cut-offs" desc="Category-wise cut-offs and merit lists after each exam." />
            <FeatureCard href="/study-material" icon={Bookmark} tone="from-sky-500 to-cyan-600" title="Notes & saved questions" desc="Bookmark tough questions and revise them later." wide />
          </div>
        </section>

        {/* 5. ACCURACY PROCESS */}
        <section className="rounded-3xl bg-brand-950 text-white p-6 sm:p-12 relative overflow-hidden">
          <div aria-hidden className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-saffron-400/15 blur-3xl" />
          <div className="relative grid lg:grid-cols-[0.8fr_1.2fr] gap-8 lg:gap-12">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-saffron-300">How we keep it accurate</span>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">Every question goes through four checks</h2>
              <p className="mt-3 text-sm text-white/65 leading-relaxed">One wrong answer can cost a mark in the real exam. That’s why accuracy comes before adding more questions.</p>
              <Link href="/support" className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-brand-950 font-bold text-sm hover:bg-saffron-100 transition-colors">
                <Flag className="w-4 h-4" /> Report an error
              </Link>
            </div>
            <ol className="grid sm:grid-cols-2 gap-3 sm:gap-4">
              {PROCESS.map((p, i) => {
                const Icon = p.icon;
                return (
                  <li key={p.title} className="rounded-2xl bg-white/[0.06] ring-1 ring-white/10 p-5">
                    <div className="flex items-center justify-between">
                      <span className="w-10 h-10 rounded-xl bg-saffron-400/15 text-saffron-300 flex items-center justify-center"><Icon className="w-5 h-5" /></span>
                      <span className="font-display text-2xl font-extrabold text-white/15">0{i + 1}</span>
                    </div>
                    <h3 className="mt-3 font-bold">{p.title}</h3>
                    <p className="mt-1 text-xs sm:text-sm text-white/60 leading-relaxed">{p.desc}</p>
                  </li>
                );
              })}
            </ol>
          </div>
        </section>

        {/* 6. EXAMS COVERED */}
        <section>
          <SectionHead eyebrow="Exams covered" title="Pick your exam and start" />
          <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
            {EXAMS.map((e) => {
              const Icon = e.icon;
              return (
                <Link key={e.name} href={e.href} className="group rounded-2xl bg-white ring-1 ring-slate-200 p-4 hover:ring-brand-300 hover:shadow-lg hover:-translate-y-0.5 transition-all">
                  <IconTile icon={Icon} tone={e.tone} small />
                  <p className="mt-3 font-bold text-slate-900">{e.name}</p>
                  <p className="text-xs text-slate-500">{e.sub}</p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 7. VALUES */}
        <section>
          <SectionHead eyebrow="What we stand for" title="Our promises to you" />
          <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {VALUES.map((v) => {
              const Icon = v.icon;
              return (
                <div key={v.title} className="rounded-3xl bg-white ring-1 ring-slate-200 p-4 sm:p-6">
                  <span className={`w-11 h-11 rounded-2xl ring-1 flex items-center justify-center ${v.tone}`}><Icon className="w-5 h-5" /></span>
                  <h3 className="mt-4 font-bold text-slate-900">{v.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 8. COMMUNITY */}
        <section className="grid md:grid-cols-[1fr_1fr_1fr] gap-4 sm:gap-5 items-stretch">
          <div className="md:pr-4 flex flex-col justify-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600">Learn with us daily</span>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Join the TaiyariBook community</h2>
            <p className="mt-2 text-sm text-slate-500">Quick revision, PYQ solutions and exam updates every day.</p>
          </div>
          <SocialCard
            href="https://www.instagram.com/taiyaribook?igsi=MWVtNDUxaXc1ZXkybw=="
            icon={Instagram}
            label="Instagram"
            handle="@taiyaribook"
            desc="Reels on formulas, GK and current affairs."
            tone="from-pink-500 via-fuchsia-500 to-orange-400"
          />
          <SocialCard
            href="https://www.youtube.com/@Taiyaribookofficial"
            icon={Youtube}
            label="YouTube"
            handle="@Taiyaribookofficial"
            desc="PYQ solutions, strategy and daily current affairs."
            tone="from-red-600 to-rose-500"
          />
        </section>

        {/* 9. FINAL CTA */}
        <section className="relative rounded-3xl bg-gradient-to-br from-brand-600 via-indigo-600 to-brand-800 text-white px-6 py-10 sm:px-12 sm:py-14 overflow-hidden">
          <div aria-hidden className="absolute -bottom-16 -right-10 w-72 h-72 rounded-full bg-saffron-400/25 blur-3xl tb-drift" />
          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight">Prepare. Practice. Succeed.</h2>
              <p className="mt-2 text-sm sm:text-base text-white/75 max-w-lg">Choose your exam and solve your first verified PYQ in under a minute.</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/exams" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white text-brand-700 font-bold text-sm hover:bg-saffron-50 transition-colors">
                <BookOpen className="w-4 h-4" /> Explore exams
              </Link>
              <Link href="/pyqs" className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 ring-1 ring-white/25 font-bold text-sm hover:bg-white/15 transition-colors">
                <CheckCircle2 className="w-4 h-4" /> Start practising
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

function SectionHead({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="max-w-2xl">
      <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600">{eyebrow}</span>
      <h2 className="mt-2 font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">{title}</h2>
    </div>
  );
}

function IconTile({ icon: Icon, tone, small }: { icon: React.ElementType; tone: string; small?: boolean }) {
  return (
    <span className={`${small ? 'w-10 h-10 rounded-xl' : 'w-12 h-12 rounded-2xl'} bg-gradient-to-br ${tone} text-white flex items-center justify-center shadow-md`}>
      <Icon className={small ? 'w-5 h-5' : 'w-6 h-6'} />
    </span>
  );
}

function FeatureCard({ href, icon, tone, title, desc, wide }: { href: string; icon: React.ElementType; tone: string; title: string; desc: string; wide?: boolean }) {
  return (
    <Link href={href} className={`group rounded-3xl bg-white ring-1 ring-slate-200 p-4 sm:p-6 hover:ring-brand-300 hover:shadow-lg transition-all flex flex-col ${wide ? 'col-span-2 lg:col-span-1' : ''}`}>
      <IconTile icon={icon} tone={tone} small />
      <h3 className="mt-4 font-bold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-slate-600 leading-relaxed">{desc}</p>
      <ArrowRight className="mt-auto pt-3 w-7 h-7 text-slate-300 group-hover:text-brand-600 group-hover:translate-x-1 transition-all" />
    </Link>
  );
}

function SocialCard({ href, icon: Icon, label, handle, desc, tone }: { href: string; icon: React.ElementType; label: string; handle: string; desc: string; tone: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="group relative rounded-3xl bg-white ring-1 ring-slate-200 p-6 hover:shadow-xl transition-all overflow-hidden">
      <span className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${tone} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
        <Icon className="w-6 h-6" />
      </span>
      <p className="mt-4 text-xs font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="font-bold text-slate-900 break-all">{handle}</p>
      <p className="mt-1 text-sm text-slate-600">{desc}</p>
      <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-slate-900 group-hover:gap-2.5 transition-all">Follow <ArrowRight className="w-4 h-4" /></span>
    </a>
  );
}

export default AboutClient;
