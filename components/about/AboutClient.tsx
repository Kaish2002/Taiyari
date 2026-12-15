'use client';

import React from 'react';
import Link from 'next/link';
import { 
  ShieldCheck, 
  Target, 
  Clock, 
  FileText, 
  Sparkles, 
  CheckCircle2, 
  ArrowRight, 
  BarChart3, 
  FileCheck, 
  Instagram, 
  Youtube, 
  Bookmark, 
  Check 
} from 'lucide-react';

export function AboutClient() {
  const stats = [
    { label: 'EXAMS COVERED', value: '50+' },
    { label: 'VERIFIED QUESTIONS', value: '15K+' },
    { label: 'PRACTICE TESTS', value: '100+' },
    { label: 'FOCUSED EXPERIENCE', value: '100%' },
  ];

  const whyExistsCards = [
    {
      title: 'Less Noise. More Preparation.',
      desc: 'No distracting ads, unnecessary popups, or cluttered interfaces. Everything is designed around focused exam preparation.',
      icon: Target,
      color: 'bg-rose-500/20 text-rose-400',
    },
    {
      title: 'Verified & Structured Content',
      desc: 'Practice with carefully organized PYQs, solutions, current affairs, revision resources, and exam-specific material.',
      icon: CheckCircle2,
      color: 'bg-emerald-500/20 text-emerald-400',
    },
    {
      title: 'Practice Like the Real Exam',
      desc: 'Experience realistic CBT layouts, timers, navigation, marking rules, and exam-style practice.',
      icon: Clock,
      color: 'bg-brand-500/20 text-brand-400',
    },
  ];

  const steps = [
    {
      number: '01',
      title: 'Choose Your Exam',
      desc: 'Select the exam you are preparing for and explore relevant resources.',
    },
    {
      number: '02',
      title: 'Practice',
      desc: 'Attempt PYQs, topic tests, and exam-pattern CBT mocks.',
    },
    {
      number: '03',
      title: 'Revise',
      desc: 'Use daily current affairs, PDFs, GK, revision notes, and quizzes.',
    },
    {
      number: '04',
      title: 'Improve',
      desc: 'Review your performance, identify weak areas, and practice smarter.',
    },
  ];

  const platformHighlights = [
    {
      title: 'Verified Previous Year Questions',
      desc: 'Practice organized PYQs with reliable answers and explanations.',
      icon: FileText,
      color: 'bg-indigo-50 text-indigo-600 border-indigo-200/80',
    },
    {
      title: 'Realistic CBT Practice',
      desc: 'Exam-style interfaces with timers, navigation, marking rules, and structured sections.',
      icon: Clock,
      color: 'bg-amber-50 text-amber-600 border-amber-200/80',
    },
    {
      title: 'Live Recruitment Updates',
      desc: 'Track vacancies, eligibility, application fees, deadlines, and official application links.',
      icon: FileCheck,
      color: 'bg-rose-50 text-rose-600 border-rose-200/80',
    },
    {
      title: 'Daily Current Affairs',
      desc: 'Stay updated through daily videos, PDFs, quizzes, and important highlights.',
      icon: Sparkles,
      color: 'bg-purple-50 text-purple-600 border-purple-200/80',
    },
    {
      title: 'Performance Analytics',
      desc: 'Understand accuracy, speed, weak topics, and areas that need more practice.',
      icon: BarChart3,
      color: 'bg-emerald-50 text-emerald-600 border-emerald-200/80',
    },
    {
      title: 'Personalized Preparation',
      desc: 'Save important questions, bookmark resources, track attempts, and build a focused preparation routine.',
      icon: Bookmark,
      color: 'bg-blue-50 text-blue-600 border-blue-200/80',
    },
  ];

  const trustPoints = [
    {
      title: 'Official Recruitment Links',
      desc: 'Application links point users toward official recruitment portals.',
    },
    {
      title: 'Clearly Organized Content',
      desc: 'Questions, current affairs, and resources are structured for easier revision.',
    },
    {
      title: 'Exam-Focused Practice',
      desc: 'Practice is designed around competitive-exam patterns and preparation needs.',
    },
    {
      title: 'Report an Error',
      desc: 'Found an incorrect question, answer, date, or recruitment detail? Help us improve it.',
    },
  ];

  return (
    <div className="space-y-16 sm:space-y-24 pb-10 sm:pb-16">

      {/* 1. HERO */}
      <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-indigo-800 text-white">
        <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-saffron-400/20 blur-3xl tb-drift" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 -left-24 w-96 h-96 rounded-full bg-indigo-400/20 blur-3xl tb-drift" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-28 sm:pt-16 sm:pb-32 text-center">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 ring-1 ring-white/15 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-saffron-300" /> About TaiyariBook
          </span>
          <h1 className="mt-4 font-display text-[30px] sm:text-5xl lg:text-[56px] font-extrabold tracking-tight leading-[1.08] max-w-4xl mx-auto">
            Built for serious aspirants, <span className="text-saffron-300">checked for accuracy</span>
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-white/70 max-w-3xl mx-auto leading-relaxed">
            TaiyariBook brings verified PYQs, real CBT practice, daily current affairs and live government form updates together in one free place.
          </p>
        </div>
        </section>

      <section className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 -mt-16 sm:-mt-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {stats.map((s, idx) => (
            <div key={idx} className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white ring-1 ring-slate-200/90 shadow-xl shadow-slate-900/10 text-center">
              <span className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 block">{s.value}</span>
              <span className="mt-1 text-[11px] font-bold uppercase text-slate-400 block tracking-wider">{s.label}</span>
            </div>
          ))}
        </div>
      </section>
      </div>

      {/* 2. WHY TAIYARIBOOK EXISTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-slate-900 text-white shadow-xl space-y-8 border border-slate-800">
          <div className="max-w-2xl space-y-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
              Why TaiyariBook Exists
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Exam preparation shouldn’t be complicated, expensive, or distracting.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-slate-300">
            {whyExistsCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div key={idx} className="p-6 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-3 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className={`w-10 h-10 rounded-xl ${card.color} flex items-center justify-center font-bold`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-white text-base">{card.title}</h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. HOW TAIYARIBOOK HELPS YOU PREPARE */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
            Structured Workflow
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            How TaiyariBook Helps You Prepare
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Everything you need to move from preparation to performance.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 relative">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 relative hover:border-brand-300 transition-all flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-black text-brand-600 bg-brand-50 w-11 h-11 rounded-2xl flex items-center justify-center border border-brand-100 group-hover:scale-105 transition-transform">
                    {step.number}
                  </span>
                  {idx < steps.length - 1 && (
                    <span className="hidden lg:block text-slate-300 font-bold text-xs">
                      →
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. PLATFORM HIGHLIGHTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="text-center space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
            Platform Highlights
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900">
            What Powers Your Preparation
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {platformHighlights.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={idx}
                className="p-7 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4 hover:border-brand-300 hover:shadow-lg transition-all flex flex-col justify-between"
              >
                <div className="space-y-3.5">
                  <div className={`w-12 h-12 rounded-2xl ${pillar.color} border flex items-center justify-center shadow-2xs`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{pillar.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {pillar.desc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. WHY TRUST TAIYARIBOOK */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-10 rounded-3xl bg-emerald-50/60 border border-emerald-200/80 shadow-2xs space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-emerald-200/60 pb-5">
            <div className="space-y-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                <span>Quality & Transparency</span>
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-emerald-950 tracking-tight">
                Why Trust TaiyariBook?
              </h2>
              <p className="text-xs sm:text-sm text-emerald-800">
                Built around accuracy, clarity, and useful preparation.
              </p>
            </div>

            <Link
              href="/support"
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm transition-all flex items-center space-x-1.5 self-start md:self-auto shrink-0"
            >
              <span>Report an Error</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {trustPoints.map((tp, idx) => (
              <div key={idx} className="p-4 rounded-2xl bg-white border border-emerald-200/90 shadow-2xs space-y-2">
                <div className="flex items-center space-x-1.5 font-bold text-emerald-900 text-sm">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{tp.title}</span>
                </div>
                <p className="text-slate-600 leading-relaxed text-xs">
                  {tp.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. SOCIAL / COMMUNITY SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="text-center space-y-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-brand-600">
            Community & Daily Learning
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            Learn With TaiyariBook Every Day
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto">
            Daily current affairs, exam strategies, quick revision, PYQ explanations, and preparation tips.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-4xl mx-auto">
          <a
            href="https://www.instagram.com/taiyaribook?igsi=MWVtNDUxaXc1ZXkybw=="
            target="_blank"
            rel="noopener noreferrer"
            className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-pink-50 via-white to-purple-50 border border-pink-200/80 hover:border-pink-300 hover:shadow-xl transition-all space-y-4 group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-pink-500 text-white flex items-center justify-center shadow-md shadow-pink-500/20 group-hover:scale-105 transition-transform">
                <Instagram className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-pink-600 uppercase tracking-wider">Official Instagram</span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-pink-600 transition-colors">@taiyaribook</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Quick revision, current affairs, formulas, exam updates, and preparation tips.
              </p>
            </div>

            <div className="pt-2 flex items-center text-xs font-bold text-pink-600 group-hover:translate-x-1 transition-transform">
              <span>Follow on Instagram →</span>
            </div>
          </a>

          <a
            href="https://www.youtube.com/@Taiyaribookofficial"
            target="_blank"
            rel="noopener noreferrer"
            className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-rose-50 via-white to-amber-50 border border-rose-200/80 hover:border-rose-300 hover:shadow-xl transition-all space-y-4 group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-600/20 group-hover:scale-105 transition-transform">
                <Youtube className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-bold text-red-600 uppercase tracking-wider">Official YouTube</span>
                <h3 className="text-lg font-black text-slate-900 group-hover:text-red-600 transition-colors">@taiyaribook</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Daily current affairs, PYQ solutions, exam strategies, and detailed preparation videos.
              </p>
            </div>

            <div className="pt-2 flex items-center text-xs font-bold text-red-600 group-hover:translate-x-1 transition-transform">
              <span>Subscribe on YouTube →</span>
            </div>
          </a>
        </div>
      </section>

      {/* 7. FINAL CALL TO ACTION */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="p-8 sm:p-12 rounded-3xl bg-slate-900 text-white text-center space-y-6 shadow-2xl border border-slate-800">
          <div className="space-y-2">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight">
              Prepare. Practice. Succeed.
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto leading-relaxed">
              Everything you need to prepare smarter for your next competitive exam.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/exams"
              className="px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-lg shadow-brand-600/30 transition-all flex items-center space-x-1.5"
            >
              <span>Explore Exams →</span>
            </Link>
            <Link
              href="/pyqs"
              className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all flex items-center space-x-1.5"
            >
              <span>Start Practicing →</span>
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}

export default AboutClient;
