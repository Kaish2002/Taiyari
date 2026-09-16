'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  HelpCircle, 
  Mail, 
  Send, 
  CheckCircle2, 
  ShieldCheck, 
  Clock, 
  Instagram, 
  Youtube, 
  ExternalLink,
  ChevronDown,
  AlertCircle,
  Flag,
  Sparkles,
  ArrowRight,
  Shield,
  MessageSquareText,
  RefreshCw
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';

interface FAQItem {
  id: string;
  q: string;
  a: string;
}

const FAQS: FAQItem[] = [
  {
    id: 'response-time',
    q: 'How long does support usually take?',
    a: 'Our student support desk typically responds within 24 business hours (Monday through Saturday, 9:00 AM – 6:00 PM IST). Inquiries involving deep academic discrepancy verification or question audit logs may occasionally take up to 48 hours for complete validation.',
  },
  {
    id: 'question-reporting',
    q: 'How do I report an incorrect PYQ answer?',
    a: 'You do not need to fill out a general support form! Whenever you practice questions in PYQ Practice or review a Mock Test, click the "Flag / Report" button directly on the question card. This automatically captures the question ID, test shift, question type, and exam metadata for immediate review by our editorial team.',
  },
  {
    id: 'technical-issue',
    q: 'How do I report a technical issue?',
    a: 'Use the "Send us a message" form on this page and select "Technical / Website Issue" as your Query Type. Please describe what happened, along with your device, browser, and relevant steps or error messages to help us diagnose and fix it rapidly.',
  },
  {
    id: 'suggest-exam',
    q: 'Can I suggest a new exam or topic?',
    a: 'Yes, absolutely! We frequently expand our question banks and mock series based on student demand. Select "New Exam / Content Request" in the form above and tell us the examination board, cycle, or subject topic you would like to see added next.',
  },
  {
    id: 'inappropriate-content',
    q: 'How can I report inappropriate content?',
    a: 'If you encounter any inappropriate feedback, copyright concerns, or spam content, select "Other Inquiry" in the form above or email our compliance desk directly at support@taiyaribook.in. We treat content integrity with the highest priority.',
  },
  {
    id: 'study-guidance',
    q: 'Do you provide study or exam-related guidance?',
    a: 'TaiyariBook provides authentic previous year papers, step-by-step verified explanations, exam analysis, and CBT practice simulators. While we do not provide one-on-one personal coaching, our platform tools and analytics are designed to help you self-evaluate your weak zones and practice effectively.',
  },
];

export function SupportClient() {
  const { profile } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [queryType, setQueryType] = useState('technical_issue');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Sync profile details if available and fields haven't been manually edited
  useEffect(() => {
    if (profile?.name && !name) {
      setName(profile.name);
    }
    if (profile?.email && !email) {
      setEmail(profile.email);
    }
  }, [profile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setErrorMessage('Please fill out all required fields before submitting.');
      return;
    }

    // Basic email check
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setErrorMessage('Please provide a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.from('support_requests').insert({
        user_id: profile?.id || null,
        name: trimmedName,
        email: trimmedEmail,
        query_type: queryType,
        message: trimmedMessage,
        status: 'open',
      });

      if (error) {
        console.error('Supabase error saving support ticket:', error);
        setErrorMessage(
          'Unable to submit your inquiry at this moment. Please check your internet connection or email us directly at support@taiyaribook.in.'
        );
      } else {
        setSubmitted(true);
      }
    } catch (err: any) {
      console.error('Support ticket submission exception:', err);
      setErrorMessage('An unexpected error occurred. Please try again or write to support@taiyaribook.in.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmitted(false);
    setMessage('');
    setErrorMessage(null);
  };

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900">
      {/* Decorative ambient background accents */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[700px] h-[360px] bg-gradient-to-tr from-brand-200/40 via-indigo-100/30 to-purple-100/30 blur-3xl opacity-70" />
        <div className="absolute top-80 right-[-10%] w-[400px] h-[400px] bg-brand-100/30 blur-3xl rounded-full opacity-50" />
      </div>

      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16 space-y-12 sm:space-y-16">
        
        {/* ============================================================ */}
        {/* 1. PREMIUM SUPPORT HERO                                      */}
        {/* ============================================================ */}
        <header className="text-center max-w-3xl mx-auto space-y-4 pt-2 sm:pt-4">
          {/* Small Badge */}
          <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200/80 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
            <span className="text-[11px] sm:text-xs font-black tracking-wider text-brand-700 uppercase">
              SUPPORT CENTER
            </span>
          </div>

          {/* Main Heading with refined gradient */}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
            How Can We{' '}
            <span className="bg-gradient-to-r from-brand-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
              Help You?
            </span>
          </h1>

          {/* Supporting Subtitle */}
          <p className="text-base sm:text-lg font-semibold text-slate-700">
            Need help? We&apos;re here for you.
          </p>

          {/* Description */}
          <p className="text-xs sm:text-sm text-slate-500 leading-relaxed max-w-2xl mx-auto">
            Report an issue, ask a question, suggest a new exam, or share feedback and our team will get back to you as soon as possible.
          </p>
        </header>

        {/* ============================================================ */}
        {/* 2. SUPPORT BENEFITS                                          */}
        {/* ============================================================ */}
        <section aria-label="Support Benefits" className="max-w-5xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            
            {/* Benefit 1 */}
            <div className="flex items-center space-x-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-brand-200 hover:shadow-sm transition-all duration-200 group">
              <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 flex items-center justify-center text-brand-600 shrink-0 group-hover:scale-105 transition-transform">
                <Clock className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-slate-900">Fast Response</h2>
                <p className="text-xs text-slate-500 leading-snug">Within 24 business hours</p>
              </div>
            </div>

            {/* Benefit 2 */}
            <div className="flex items-center space-x-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-emerald-200 hover:shadow-sm transition-all duration-200 group">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0 group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-slate-900">Trusted Support</h2>
                <p className="text-xs text-slate-500 leading-snug">Real humans, not bots</p>
              </div>
            </div>

            {/* Benefit 3 */}
            <div className="flex items-center space-x-4 p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-indigo-200 hover:shadow-sm transition-all duration-200 group">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0 group-hover:scale-105 transition-transform">
                <Sparkles className="w-6 h-6" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-slate-900">Better Together</h2>
                <p className="text-xs text-slate-500 leading-snug">Your feedback makes TaiyariBook better</p>
              </div>
            </div>

          </div>
        </section>

        {/* ============================================================ */}
        {/* 3. MAIN SUPPORT AREA (TWO COLUMNS ON DESKTOP)               */}
        {/* ============================================================ */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* ─────────────────────────────────────────────────────────── */}
          {/* LEFT: PREMIUM "SEND US A MESSAGE" FORM CARD                */}
          {/* ─────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-7 bg-gradient-to-br from-indigo-50/80 via-brand-50/40 to-white rounded-3xl border border-brand-200/90 shadow-sm p-6 sm:p-8 lg:p-10 relative">
            {submitted ? (
              <div className="py-10 sm:py-14 text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
                <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-9 h-9" />
                </div>
                
                <div className="space-y-2 max-w-md mx-auto">
                  <span className="inline-block px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold uppercase tracking-wider">
                    Ticket Logged Successfully
                  </span>
                  <h3 className="text-2xl font-black text-slate-900 tracking-tight">
                    Message Received!
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    Thank you for reaching out, <strong>{name}</strong>. We have registered your request and our support desk will respond directly to <strong className="text-slate-900">{email}</strong> within 24 business hours.
                  </p>
                </div>

                <div className="pt-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="inline-flex items-center space-x-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs tracking-wide shadow-md shadow-brand-500/20 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Send Another Message</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Form Heading & Subheading */}
                <div className="space-y-1.5 border-b border-brand-100/80 pb-5">
                  <div className="flex items-center space-x-2.5 text-brand-600">
                    <div className="w-8 h-8 rounded-xl bg-brand-100 border border-brand-200 flex items-center justify-center text-brand-700 shrink-0">
                      <MessageSquareText className="w-4 h-4" />
                    </div>
                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                      Send us a message
                    </h2>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Fill in the details below and our team will get back to you.
                  </p>
                </div>

                {/* Inline Error Alert */}
                {errorMessage && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start space-x-2.5 animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <span className="font-bold block">Submission Error</span>
                      <p>{errorMessage}</p>
                    </div>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5" noValidate={false}>
                  {/* Row: Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {/* Full Name */}
                    <div className="space-y-1.5">
                      <label 
                        htmlFor="support-name" 
                        className="block text-xs font-bold text-slate-700 tracking-wide uppercase"
                      >
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="support-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Ganesh"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-white text-slate-900 text-sm placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                      />
                    </div>

                    {/* Email Address */}
                    <div className="space-y-1.5">
                      <label 
                        htmlFor="support-email" 
                        className="block text-xs font-bold text-slate-700 tracking-wide uppercase"
                      >
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="support-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="e.g. aspirant@example.com"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-white text-slate-900 text-sm placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all"
                      />
                    </div>
                  </div>

                  {/* Query Type */}
                  <div className="space-y-1.5">
                    <label 
                      htmlFor="support-query-type" 
                      className="block text-xs font-bold text-slate-700 tracking-wide uppercase"
                    >
                      Query Type <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <select
                        id="support-query-type"
                        value={queryType}
                        onChange={(e) => setQueryType(e.target.value)}
                        className="w-full appearance-none px-4 py-3 rounded-xl border border-slate-200/90 bg-white text-slate-900 text-sm font-medium shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all pr-10 cursor-pointer"
                      >
                        <option value="technical_issue">Technical / Website Issue</option>
                        <option value="mock_test_issue">Mock Test Scoring / Interface Issue</option>
                        <option value="question_report">Question / Answer Key Discrepancy</option>
                        <option value="account_issue">Account &amp; Profile Query</option>
                        <option value="content_request">New Exam / Content Request</option>
                        <option value="other">Other Inquiry</option>
                      </select>
                      <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* Detailed Message */}
                  <div className="space-y-1.5">
                    <label 
                      htmlFor="support-message" 
                      className="block text-xs font-bold text-slate-700 tracking-wide uppercase"
                    >
                      Detailed Message <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="support-message"
                      required
                      rows={5}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder={"Describe your query in detail...\nInclude relevant links, screenshots, or steps if applicable."}
                      className="w-full p-4 rounded-xl border border-slate-200/90 bg-white text-slate-900 text-sm placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all resize-y"
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3.5 px-6 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-sm shadow-md shadow-brand-500/20 hover:shadow-lg hover:shadow-brand-500/30 transition-all flex items-center justify-center space-x-2 active:scale-[0.99] cursor-pointer"
                    >
                      {submitting ? (
                        <>
                          <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span>Submitting Request...</span>
                        </>
                      ) : (
                        <>
                          <span>Submit Support Request</span>
                          <Send className="w-4 h-4" />
                        </>
                      )}
                    </button>

                    {/* Subtle Privacy Reassurance */}
                    <div className="flex items-center justify-center space-x-1.5 text-[11px] text-slate-400 text-center">
                      <Shield className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>Your details are only used to respond to your query. We respect your privacy.</span>
                    </div>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* ─────────────────────────────────────────────────────────── */}
          {/* RIGHT: SUPPORT INFORMATION CARDS STACK                      */}
          {/* ─────────────────────────────────────────────────────────── */}
          <aside className="lg:col-span-5 space-y-6">
            
            {/* CARD A: SUPPORT AT A GLANCE (DARK NAVY GRADIENT) */}
            <div className="relative overflow-hidden p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white border border-slate-800/90 shadow-lg">
              {/* Subtle ambient circle inside dark card */}
              <div className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-brand-500/10 blur-2xl" />

              <div className="space-y-5 relative">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                    <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-300">
                      DESK HOURS &amp; CHANNELS
                    </span>
                  </div>
                  <h3 className="text-xl font-black text-white tracking-tight">
                    Support at a Glance
                  </h3>
                </div>

                <div className="space-y-4 pt-1">
                  {/* Point 1: Fast Response */}
                  <div className="flex items-start space-x-3.5 p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white block">Fast Response</span>
                      <p className="text-[11px] text-slate-300 leading-snug">
                        We usually reply within 24 business hours.
                      </p>
                    </div>
                  </div>

                  {/* Point 2: Email Support */}
                  <div className="flex items-start space-x-3.5 p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="w-9 h-9 rounded-xl bg-brand-500/15 border border-brand-500/30 flex items-center justify-center text-brand-300 shrink-0 mt-0.5">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white block">Email Support</span>
                      <a 
                        href="mailto:support@taiyaribook.in" 
                        className="text-[11px] font-mono text-brand-300 hover:text-brand-200 underline underline-offset-2 transition-colors block"
                      >
                        support@taiyaribook.in
                      </a>
                    </div>
                  </div>

                  {/* Point 3: Question Review */}
                  <div className="flex items-start space-x-3.5 p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
                      <ShieldCheck className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-white block">Question Review</span>
                      <p className="text-[11px] text-slate-300 leading-snug">
                        Reported academic discrepancies are carefully reviewed by our team.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* CARD B: QUESTION ERROR REPORTING (HIGHLIGHTED CARD) */}
            <div className="p-6 rounded-3xl bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-white border border-amber-200/90 shadow-2xs space-y-3.5">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
                  <Flag className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                  Found something incorrect?
                </h4>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                You don&apos;t need to submit a support request. Use the Report button directly on any question in PYQ Practice or Mock Tests and we&apos;ll review it.
              </p>

              <div className="pt-1">
                <Link
                  href="/pyqs"
                  className="inline-flex items-center space-x-1.5 text-xs font-bold text-amber-800 hover:text-amber-900 transition-colors group"
                >
                  <span>Learn More</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </div>

            {/* CARD C: OFFICIAL CHANNELS ("Connect With Us") */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
              <div className="space-y-1">
                <h4 className="text-xs font-black uppercase tracking-wider text-slate-700">
                  Connect With Us
                </h4>
                <p className="text-xs text-slate-500">
                  Follow official announcements, exam shifts updates, and community guides.
                </p>
              </div>

              <div className="space-y-2.5">
                {/* Instagram */}
                <a
                  href="https://www.instagram.com/taiyaribook?igsi=MWVtNDUxaXc1ZXkybw=="
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 hover:border-pink-300 hover:bg-pink-50/30 text-slate-700 transition-all duration-150 group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-pink-600 group-hover:scale-105 transition-transform shadow-2xs">
                      <Instagram className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block group-hover:text-pink-600 transition-colors">
                        Instagram
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        @taiyaribook
                      </span>
                    </div>
                  </div>
                  <div className="inline-flex items-center space-x-1 text-xs font-bold text-slate-400 group-hover:text-pink-600 transition-colors">
                    <span className="text-[11px] hidden sm:inline">Follow</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </div>
                </a>

                {/* YouTube */}
                <a
                  href="https://www.youtube.com/@Taiyaribookofficial"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80 hover:border-red-300 hover:bg-red-50/30 text-slate-700 transition-all duration-150 group"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/80 flex items-center justify-center text-red-600 group-hover:scale-105 transition-transform shadow-2xs">
                      <Youtube className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block group-hover:text-red-600 transition-colors">
                        YouTube
                      </span>
                      <span className="text-[11px] text-slate-500 font-medium">
                        @taiyaribook
                      </span>
                    </div>
                  </div>
                  <div className="inline-flex items-center space-x-1 text-xs font-bold text-slate-400 group-hover:text-red-600 transition-colors">
                    <span className="text-[11px] hidden sm:inline">Subscribe</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </div>
                </a>
              </div>
            </div>

          </aside>

        </div>

        {/* ============================================================ */}
        {/* 4. FREQUENTLY ASKED QUESTIONS (ACCORDION)                    */}
        {/* ============================================================ */}
        <section aria-labelledby="faq-heading" className="max-w-4xl mx-auto space-y-6 pt-4 sm:pt-8">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[11px] sm:text-xs font-bold uppercase tracking-wider">
              <HelpCircle className="w-3.5 h-3.5 text-slate-600" />
              <span>HELPFUL ANSWERS</span>
            </div>
            <h2 id="faq-heading" className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 max-w-xl mx-auto">
              Find quick answers to common questions. Can&apos;t find what you&apos;re looking for? Send us a message.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.id}
                  className={`rounded-2xl bg-white border transition-all duration-200 overflow-hidden ${
                    isOpen 
                      ? 'border-brand-300 shadow-sm' 
                      : 'border-slate-200/90 hover:border-slate-300 shadow-2xs'
                  }`}
                >
                  <button
                    type="button"
                    id={`faq-btn-${idx}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${idx}`}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full p-4 sm:p-5 text-left flex items-center justify-between gap-3 select-none hover:bg-slate-50/60 transition-colors cursor-pointer"
                  >
                    <span className="text-xs sm:text-sm font-bold text-slate-900 pr-2">
                      {faq.q}
                    </span>
                    <span 
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isOpen ? 'bg-brand-50 text-brand-600' : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      <ChevronDown
                        className={`w-4 h-4 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {isOpen && (
                    <div
                      id={`faq-answer-${idx}`}
                      role="region"
                      aria-labelledby={`faq-btn-${idx}`}
                      className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 bg-slate-50/30 animate-in fade-in duration-150"
                    >
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

      </div>
    </div>
  );
}

export default SupportClient;
