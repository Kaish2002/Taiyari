'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Bell, 
  CheckCircle2, 
  Clock, 
  Sparkles, 
  BookOpen, 
  FileText, 
  BarChart3, 
  Zap, 
  Award, 
  Building2, 
  MapPin, 
  Layers,
  GraduationCap,
  ShieldCheck,
  Check
} from 'lucide-react';
import { Exam } from '@/lib/types';

interface ExamComingSoonProps {
  exam: Exam;
}

export const ExamComingSoon: React.FC<ExamComingSoonProps> = ({ exam }) => {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;

    setSubmitting(true);
    // Simulate notification interest registration
    setTimeout(() => {
      setSubmitting(false);
      setSubscribed(true);
      if (typeof window !== 'undefined') {
        try {
          const stored = JSON.parse(localStorage.getItem('tb_notify_exams') || '[]');
          if (!stored.includes(exam.slug)) {
            stored.push(exam.slug);
            localStorage.setItem('tb_notify_exams', JSON.stringify(stored));
          }
        } catch (_) {}
      }
    }, 400);
  };

  const plannedFeatures = [
    {
      icon: BookOpen,
      title: 'Topic-wise Question Bank',
      description: 'Extensive questions mapped strictly to the latest syllabus with bilingual step-by-step solutions.'
    },
    {
      icon: FileText,
      title: 'Previous Year Question (PYQ) Papers',
      description: 'Original papers from past years with authentic answer keys and sectional analytics.'
    },
    {
      icon: BarChart3,
      title: 'All-India Rank Mock Tests',
      description: 'Real exam pattern simulation with percentile scoring, negative marking, and weak-area diagnosis.'
    },
    {
      icon: Zap,
      title: 'High-Yield Formula Capsules',
      description: 'Quick revision summaries, mnemonic sheets, and short-cut tricks designed for rapid review.'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 pb-20">
      {/* Breadcrumb Header */}
      <div className="border-b border-slate-200/80 bg-white sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs text-slate-500 overflow-x-auto whitespace-nowrap">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <span>/</span>
            <Link href="/exams" className="hover:text-slate-900 transition-colors">Exams</Link>
            <span>/</span>
            {exam.category && (
              <>
                <Link 
                  href={`/exams?category=${exam.category.slug}`} 
                  className="hover:text-slate-900 transition-colors font-medium text-slate-600"
                >
                  {exam.category.name}
                </Link>
                <span>/</span>
              </>
            )}
            <span className="font-semibold text-slate-900">{exam.short_code || exam.name}</span>
          </div>

          <Link
            href="/exams"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700 bg-brand-50/80 hover:bg-brand-50 px-3 py-1.5 rounded-lg transition-colors shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All Exams</span>
          </Link>
        </div>
      </div>

      {/* Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50/70 to-slate-100/40 border-b border-slate-200/80 pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div className="absolute inset-0 bg-grid-slate-100 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] pointer-events-none" />
        
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold tracking-wide uppercase shadow-2xs mb-5 animate-pulse">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Preparation Module Coming Soon</span>
          </div>

          {/* Exam Title */}
          <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight sm:leading-none mb-4">
            {exam.name}
          </h1>

          {/* Conducting Body & Tags */}
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-xs font-medium text-slate-600 mb-6">
            {exam.conducting_body && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-slate-200 text-slate-700 shadow-2xs">
                <Building2 className="w-3.5 h-3.5 text-brand-600" />
                {exam.conducting_body}
              </span>
            )}
            {exam.state && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-slate-200 text-slate-700 shadow-2xs">
                <MapPin className="w-3.5 h-3.5 text-rose-500" />
                {exam.state}
              </span>
            )}
            {exam.exam_level && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-slate-200 text-slate-700 shadow-2xs">
                <GraduationCap className="w-3.5 h-3.5 text-indigo-600" />
                {exam.exam_level}
              </span>
            )}
            {exam.category && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-slate-200 text-slate-700 shadow-2xs">
                <Layers className="w-3.5 h-3.5 text-teal-600" />
                {exam.category.name}
              </span>
            )}
          </div>

          {/* Description */}
          {exam.description && (
            <p className="max-w-3xl mx-auto text-slate-600 text-sm sm:text-base leading-relaxed mb-8">
              {exam.description}
            </p>
          )}

          {/* Notify Form */}
          <div className="max-w-md mx-auto bg-white p-2 rounded-2xl border border-slate-200/90 shadow-md">
            {subscribed ? (
              <div className="py-2.5 px-4 flex items-center justify-center gap-2 text-emerald-700 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>You will be notified as soon as {exam.short_code || exam.name} goes live!</span>
              </div>
            ) : (
              <form onSubmit={handleNotifySubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email to get early access..."
                  required
                  className="flex-1 px-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 transition-all text-slate-800 placeholder-slate-400"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm shadow-sm transition-all hover:shadow-brand-600/20 active:scale-[0.98] disabled:opacity-70 shrink-0"
                >
                  <Bell className="w-4 h-4" />
                  <span>{submitting ? 'Subscribing...' : 'Get Notified'}</span>
                </button>
              </form>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-2.5">
            Free early access notification. No spam, only launch updates.
          </p>
        </div>
      </div>

      {/* Main Content Details */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-10">
        {/* Eligibility & Selection Process Info Cards */}
        {(exam.eligibility || exam.selection_process) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {exam.eligibility && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">Eligibility & Qualifications</h2>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {exam.eligibility}
                </p>
              </div>
            )}

            {exam.selection_process && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs">
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Award className="w-4 h-4" />
                  </div>
                  <h2 className="text-base font-bold text-slate-900">Selection Process & Stages</h2>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                  {exam.selection_process}
                </p>
              </div>
            )}
          </div>
        )}

        {/* What's Coming in this Module */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-6 sm:p-8 shadow-2xs">
          <div className="text-center max-w-xl mx-auto mb-8">
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mb-2">
              What is being prepared for {exam.short_code || exam.name}?
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Our academic team and subject-matter experts are curating authoritative study material and authentic PYQs.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {plannedFeatures.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <div 
                  key={idx} 
                  className="flex items-start gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 mb-1">{feat.title}</h3>
                    <p className="text-xs text-slate-500 leading-relaxed">{feat.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* CTA to browse other active exams */}
        <div className="rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-700 p-6 sm:p-8 text-white flex flex-col sm:flex-row items-center justify-between gap-6 shadow-md">
          <div className="text-center sm:text-left">
            <h3 className="text-lg sm:text-xl font-extrabold mb-1">
              Start practicing with our live exam hubs today
            </h3>
            <p className="text-xs sm:text-sm text-brand-100 max-w-md">
              Explore thousands of verified practice questions, real CBT mock tests, and previous year papers across SSC, UPSC, Banking, and more.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/exams"
              className="px-5 py-2.5 rounded-xl bg-white text-brand-700 font-black text-xs sm:text-sm shadow hover:bg-brand-50 transition-all active:scale-[0.98]"
            >
              Browse All Live Exams
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExamComingSoon;
