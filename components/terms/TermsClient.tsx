'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileText,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  UserCheck,
  AlertTriangle,
  Scale,
  Calendar,
  RefreshCw,
  Building2,
  MapPin,
  Mail,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  XCircle,
  HelpCircle,
  BookOpen,
  Sparkles,
  Zap,
  Server,
  Layers,
  Award,
  Trash2,
} from 'lucide-react';

interface TocItem {
  id: string;
  title: string;
  badge?: string;
}

const sections: TocItem[] = [
  { id: 'section-1', title: '1. Introduction & Acceptance' },
  { id: 'section-2', title: '2. About TaiyariBook' },
  { id: 'section-3', title: '3. Eligibility and Platform Use' },
  { id: 'section-4', title: '4. Account Registration & Security' },
  { id: 'section-5', title: '5. Platform Services' },
  { id: 'section-6', title: '6. Free Access & Future Changes' },
  { id: 'section-7', title: '7. Educational / Exam Prep Use' },
  { id: 'section-8', title: '8. User Responsibilities' },
  { id: 'section-9', title: '9. Prohibited Activities', badge: 'Enforced' },
  { id: 'section-10', title: '10. Intellectual Property Rights' },
  { id: 'section-11', title: '11. PYQs & Third-Party Materials' },
  { id: 'section-12', title: '12. Feedback, Reports & Submissions' },
  { id: 'section-13', title: '13. Third-Party Services & Links' },
  { id: 'section-14', title: '14. Accuracy, Availability & Changes' },
  { id: 'section-15', title: '15. Mock Tests, Scores & Metrics' },
  { id: 'section-16', title: '16. Suspension & Termination' },
  { id: 'section-17', title: '17. Account Deletion Requests' },
  { id: 'section-18', title: '18. Disclaimer of Warranties' },
  { id: 'section-19', title: '19. Limitation of Liability' },
  { id: 'section-20', title: '20. Indemnification' },
  { id: 'section-21', title: '21. Changes to These Terms' },
  { id: 'section-22', title: '22. Governing Law & Jurisdiction', badge: 'Legal' },
  { id: 'section-23', title: '23. Contact Information' },
];

export function TermsClient() {
  const [activeSection, setActiveSection] = useState<string>('section-1');

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: '-100px 0px -60% 0px', threshold: 0 }
    );

    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  const scrollToSection = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const target = document.getElementById(id);
    if (target) {
      const topOffset = 90;
      const elementPosition = target.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - topOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      });
      setActiveSection(id);
    }
  };

  return (
    <div className="bg-slate-50 min-h-screen text-slate-900 pb-20">
      {/* ─────────────────────────────────────────────────────────── */}
      {/* 1. HERO HEADER                                              */}
      {/* ─────────────────────────────────────────────────────────── */}
      <section className="bg-gradient-to-b from-white to-slate-100/70 border-b border-slate-200/80 pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center space-y-4">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-700 text-xs font-bold uppercase tracking-wider shadow-2xs">
              <Scale className="w-4 h-4 text-brand-600" />
              <span>Terms of Service &amp; User Agreement</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              TaiyariBook Terms of Service
            </h1>

            <p className="text-base sm:text-lg text-slate-600 font-normal max-w-2xl mx-auto leading-relaxed">
              These Terms govern your access to and use of the TaiyariBook educational platform,
              mock examinations, study tools, and recruitment information trackers.
            </p>

            <div className="pt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-500 font-medium">
              <span className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Effective Date: <strong className="text-slate-700">15 September 2026</strong></span>
              </span>
              <span className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-2xs">
                <RefreshCw className="w-3.5 h-3.5 text-slate-400" />
                <span>Last Updated: <strong className="text-slate-700">15 September 2026</strong></span>
              </span>
              <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-lg border border-emerald-200 shadow-2xs">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Jurisdiction: Aligarh, Uttar Pradesh, India (Subject to applicable law)</span>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* 2. MAIN LAYOUT: STICKY TOC + CONTENT PANELS                 */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* STICKY TOC (DESKTOP) */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
            <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-3 max-h-[calc(100vh-8rem)] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Contents &amp; Sections
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  23 Sections
                </span>
              </div>

              <nav className="space-y-1 text-xs">
                {sections.map((sec) => {
                  const isActive = activeSection === sec.id;
                  return (
                    <a
                      key={sec.id}
                      href={`#${sec.id}`}
                      onClick={(e) => scrollToSection(e, sec.id)}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-all ${
                        isActive
                          ? 'bg-brand-50 text-brand-700 font-bold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate pr-2">{sec.title}</span>
                      {sec.badge && (
                        <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                          sec.badge === 'Enforced'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {sec.badge}
                        </span>
                      )}
                    </a>
                  );
                })}
              </nav>

              <div className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 space-y-2">
                <p>
                  Questions about our terms? Reach our student desk at{' '}
                  <a href="mailto:support@taiyaribook.com" className="text-brand-600 font-bold hover:underline">
                    support@taiyaribook.com
                  </a>
                </p>
                <div className="pt-1">
                  <Link
                    href="/privacy-policy"
                    className="inline-flex items-center text-brand-600 font-semibold hover:underline"
                  >
                    <span>View Privacy Policy</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </Link>
                </div>
                <div>
                  <Link
                    href="/disclaimer"
                    className="inline-flex items-center text-brand-600 font-semibold hover:underline"
                  >
                    <span>View Platform Disclaimer</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* MAIN ARTICLES CONTAINER */}
          <main className="lg:col-span-8 space-y-8 min-w-0">

            {/* SECTION 1 */}
            <article id="section-1" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <FileText className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 1</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                1. Introduction &amp; Acceptance
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Welcome to <strong>TaiyariBook</strong> (accessible at{' '}
                  <a href="https://www.taiyaribook.com" className="text-brand-600 font-semibold hover:underline">
                    https://www.taiyaribook.com
                  </a>
                  ). These Terms of Service (&ldquo;Terms&rdquo;) constitute a legally binding agreement between you
                  (&ldquo;User&rdquo;, &ldquo;Candidate&rdquo;, &ldquo;Aspirant&rdquo;, or &ldquo;you&rdquo;) and
                  TaiyariBook (&ldquo;the Platform&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo;).
                </p>
                <p>
                  By browsing, registering an account, attempting mock examinations, downloading previous-year question
                  materials, or otherwise utilizing any feature of the Platform, you acknowledge that you have read,
                  understood, and agree to be bound by these Terms and our accompanying{' '}
                  <Link href="/privacy-policy" className="text-brand-600 font-bold hover:underline">
                    Privacy Policy
                  </Link>
                  {' '}and{' '}
                  <Link href="/disclaimer" className="text-brand-600 font-bold hover:underline">
                    Platform Disclaimer
                  </Link>
                  .
                </p>
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 space-y-1.5">
                  <strong className="font-bold block">Important Notice Regarding Non-Agreement:</strong>
                  <p>
                    If you do not agree to these Terms in their entirety, you must immediately discontinue your access to
                    and use of the Platform.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 2 */}
            <article id="section-2" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Building2 className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 2</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                2. About TaiyariBook
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  TaiyariBook operates as an independent educational examination preparation platform dedicated to assisting
                  candidates preparing for competitive examinations in India.
                </p>
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Platform / Operating Name:</span>
                    <span className="sm:col-span-2 font-semibold text-slate-800">TaiyariBook</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Platform Website:</span>
                    <span className="sm:col-span-2 text-slate-800">https://www.taiyaribook.com</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Public Address:</span>
                    <span className="sm:col-span-2 text-slate-800">Aligarh, Uttar Pradesh – 202002, India</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Support &amp; Inquiries:</span>
                    <span className="sm:col-span-2 font-mono text-slate-800">support@taiyaribook.com</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  TaiyariBook is an independent private educational initiative. As detailed in our{' '}
                  <Link href="/disclaimer" className="text-brand-600 font-semibold hover:underline">
                    Disclaimer
                  </Link>
                  , TaiyariBook is not a government agency, recruiting commission, or affiliated with any official authority.
                </p>
              </div>
            </article>

            {/* SECTION 3 */}
            <article id="section-3" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <UserCheck className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 3</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                3. Eligibility and Platform Use
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  The Platform is intended for individuals preparing for competitive examinations (including, but not limited
                  to, SSC, UPSC, CUET, NEET, Railway, Banking, and State examinations) and individuals seeking educational resources.
                </p>
                <div className="space-y-2">
                  <h3 className="font-bold text-slate-900 text-sm">Age and Minor Users:</h3>
                  <p>
                    Because many competitive examinations (such as CUET UG, NEET UG, and SSC CHSL) are taken by high school
                    or secondary school students, individuals under the age of eighteen (18) (&ldquo;minors&rdquo;) may use the Platform.
                    If you are under 18 years of age, you represent and agree that you access and use the Platform with the
                    knowledge, permission, and guidance of your parent or legal guardian.
                  </p>
                  <p className="text-xs text-slate-500">
                    TaiyariBook intends to maintain its privacy and data-handling practices in accordance with applicable law
                    and will update its processes as applicable statutory and regulatory requirements take effect. Please review
                    Section 9 of our{' '}
                    <Link href="/privacy-policy" className="text-brand-600 font-semibold hover:underline">
                      Privacy Policy
                    </Link>{' '}
                    for comprehensive disclosures regarding minor candidate data.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 4 */}
            <article id="section-4" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Lock className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 4</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                4. Account Registration &amp; Security
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  While certain informational portions of the Platform may be viewed without registration, attempting mock tests,
                  saving practice progress, bookmarking questions, and accessing personalized preparation dashboards require creating an account.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-2.5">
                  <h3 className="font-bold text-slate-900">Registration &amp; Credentials:</h3>
                  <ul className="space-y-1.5 list-disc list-inside text-xs text-slate-600">
                    <li><strong>Authentication Methods:</strong> You may register using your email address and password, or via Google OAuth single sign-on.</li>
                    <li><strong>Credential Confidentiality:</strong> You are responsible for maintaining the confidentiality of your login credentials and are solely responsible for all activities occurring under your account.</li>
                    <li><strong>Password Reset:</strong> If you forget your password, you may request a password reset link to your registered email address through our sign-in interface.</li>
                    <li><strong>Email Updates:</strong> In our current system implementation, email addresses cannot be modified self-service through the Profile Settings interface. Please ensure you sign up with an active, accessible email account.</li>
                    <li><strong>Single Account Principle:</strong> Accounts are individual and non-transferable. You agree not to share, sell, or transfer your login access to any other person.</li>
                  </ul>
                </div>
              </div>
            </article>

            {/* SECTION 5 */}
            <article id="section-5" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Layers className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 5</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                5. Platform Services
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  TaiyariBook provides candidates with a suite of digital exam-preparation tools, including:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">CBT Mock Examinations</strong>
                    <p className="text-slate-600">Simulated test environments with timers, question palettes, positive/negative marking rules, and analytical scorecards.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">Previous Year Questions (PYQs)</strong>
                    <p className="text-slate-600">Shift-wise past examination papers with question-by-question practice and downloadable PDF formats.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">Live Government Recruitment Tracker</strong>
                    <p className="text-slate-600">Aggregated updates on vacancies, eligibility parameters, application deadlines, admit card releases, and cutoff trends.</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">Daily Current Affairs &amp; Study Notes</strong>
                    <p className="text-slate-600">Daily educational capsules, GK revision notes, quizzes, and spaced-repetition memory review tools.</p>
                  </div>
                </div>
              </div>
            </article>

            {/* SECTION 6 */}
            <article id="section-6" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Zap className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 6</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                6. Free Access &amp; Future Changes
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  <strong>Current Free Posture:</strong> Core access to TaiyariBook mock tests, PYQs, practice drills, and
                  recruitment information is currently provided free of charge to registered candidates.
                </p>
                <p>
                  <strong>Modifications and Service Adjustments:</strong> TaiyariBook reserves the right to modify, suspend,
                  update, or discontinue any feature, test series, question bank, or service at any time without prior liability.
                </p>
                <p>
                  <strong>Potential Future Offerings:</strong> While core practice is free today, TaiyariBook may introduce
                  optional premium features, specialized test series, or paid digital services in the future. Any future commercial
                  offerings will be announced with clear pricing, terms of purchase, and applicable refund terms prior to billing.
                  No payment processing gateway is currently active or integrated into the Platform.
                </p>
              </div>
            </article>

            {/* SECTION 7 */}
            <article id="section-7" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <BookOpen className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 7</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                7. Educational / Exam Preparation Use
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  All materials, questions, solutions, test simulations, and articles provided on TaiyariBook are intended
                  strictly for <strong>bona fide personal educational preparation</strong>.
                </p>
                <p>
                  You are granted a limited, personal, non-exclusive, non-transferable, and revocable license to access
                  and view content on the Platform solely for your individual exam preparation. You may not use Platform content
                  for commercial distribution, resale, institutional licensing, or incorporation into competing commercial products
                  without express prior written consent from TaiyariBook.
                </p>
              </div>
            </article>

            {/* SECTION 8 */}
            <article id="section-8" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 8</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                8. User Responsibilities
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  As a user of the Platform, you agree to:
                </p>
                <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm pl-1">
                  <li>Provide accurate, truthful, and up-to-date information during account registration and profile setup.</li>
                  <li>Use the Platform in compliance with all applicable local, state, national, and international laws and regulations.</li>
                  <li>Independently verify all recruitment notices, application fee deadlines, eligibility rules, and official dates directly on the primary portal of the relevant examination authority before making academic or financial commitments.</li>
                  <li>Promptly notify our support desk if you detect any unauthorized use of your account or potential security compromise.</li>
                </ul>
              </div>
            </article>

            {/* SECTION 9 */}
            <article id="section-9" className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-rose-200 shadow-sm space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-rose-600 text-white font-black text-[10px] uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                Strictly Enforced
              </div>
              <div className="flex items-center gap-2.5 text-rose-600">
                <ShieldAlert className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-rose-700">Section 9</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                9. Prohibited Activities
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  To maintain the integrity, availability, and security of the Platform for all aspirants, the following
                  activities are strictly prohibited:
                </p>
                <div className="p-4 rounded-2xl bg-rose-50/70 border border-rose-200 text-xs text-rose-950 space-y-2">
                  <ul className="space-y-2 list-disc list-inside">
                    <li><strong>Scraping &amp; Automated Extraction:</strong> Deploying any robot, spider, crawler, scraper, script, or automated tool to extract, harvest, index, or bulk-copy questions, answer keys, solutions, cutoffs, or database records from the Platform.</li>
                    <li><strong>Unauthorized Access &amp; Penetration:</strong> Attempting to bypass, circumvent, or disable authentication mechanisms, Row Level Security (RLS) rules, rate limits, or administrative access controls.</li>
                    <li><strong>Reverse Engineering:</strong> Decompiling, disassembling, deciphering, or reverse engineering any software, algorithm, or underlying code comprising the Platform, except to the extent permitted by applicable law.</li>
                    <li><strong>Operational Interference:</strong> Overloading, flooding, attacking, or launching denial-of-service (DoS/DDoS) actions against Platform infrastructure, servers, or APIs.</li>
                    <li><strong>Malicious Code Injection:</strong> Submitting or transmitting any virus, Trojan, worm, malicious script, SQL injection, Cross-Site Scripting (XSS) payload, or harmful code via support forms, query fields, or report textareas.</li>
                    <li><strong>Cheating &amp; Score Manipulation:</strong> Tampering with client-side timers, fabricating test submission payloads, falsifying scorecards, or attempting to manipulate comparative percentile calculations.</li>
                    <li><strong>Impersonation &amp; Misrepresentation:</strong> Impersonating any person, candidate, staff member, or government official, or misrepresenting your affiliation with any entity or recruiting body.</li>
                    <li><strong>Abuse of Support Channels:</strong> Submitting frivolous, spam, harassing, defamatory, or deceptive inquiries or question discrepancy reports through our support desk.</li>
                  </ul>
                </div>
              </div>
            </article>

            {/* SECTION 10 */}
            <article id="section-10" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Sparkles className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 10</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                10. Intellectual Property Rights
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  The Platform contains a combination of proprietary original material created by TaiyariBook and
                  publicly referenced examination materials:
                </p>
                <div className="space-y-2.5">
                  <h3 className="font-bold text-slate-900 text-sm">TaiyariBook Proprietary Assets:</h3>
                  <p>
                    All brand identifiers, the &ldquo;TaiyariBook&rdquo; name, logo, graphic designs, software source code,
                    user interface layouts, database structures, algorithmic workflows, original pedagogical explanations,
                    formula sheets, static GK notes, and curated question tags are the intellectual property of TaiyariBook
                    and its operators, protected under copyright and applicable intellectual property laws.
                  </p>
                  <p>
                    You agree not to copy, duplicate, reproduce, modify, create derivative works from, frame, mirror, or
                    publicly display any proprietary element of the Platform without prior written authorization.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 11 */}
            <article id="section-11" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <BookOpen className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 11</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                11. Previous-Year Questions &amp; Third-Party Materials
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Certain examination materials and government information reproduced or referenced on the Platform originate
                  from third parties or public authorities. TaiyariBook does not claim ownership of underlying third-party
                  materials merely by displaying, organizing, or referencing them.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                  <p>
                    <strong>Public Provenance:</strong> Questions, provisional and final answer keys, syllabus frameworks,
                    and notification brochures originally formulated by public examination bodies (such as SSC, UPSC, NTA,
                    RRB, IBPS, and State PSCs) are referenced and curated for fair educational preparation and revision.
                  </p>
                  <p>
                    <strong>TaiyariBook Value-Add:</strong> TaiyariBook retains all rights in its original step-by-step
                    mathematical and logical solutions, pedagogical explanations, mnemonic devices, digital typesetting,
                    taxonomical tagging, difficulty classifications, and structural database compilation.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 12 */}
            <article id="section-12" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <HelpCircle className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 12</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                12. User Feedback, Reports &amp; Submissions
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Candidates may submit question discrepancy reports, typo corrections, support inquiries, and personal
                  notes on bookmarked items. Users do not have access to post public forum comments, community threads,
                  or upload unsolicited files.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-2">
                  <h3 className="font-bold text-slate-900">Feedback License:</h3>
                  <p className="text-slate-600 text-xs">
                    When you submit feedback, suggestions, or question error reports to TaiyariBook, you grant us a
                    non-exclusive, worldwide, royalty-free, perpetual, and transferable permission to use, evaluate,
                    incorporate, and display such corrections to rectify academic errors and improve the quality of the
                    Platform for all aspirants, subject to applicable law and our Privacy Policy.
                  </p>
                  <p className="text-slate-500 text-xs">
                    You represent that your submissions do not violate any third-party intellectual property or confidentiality obligations.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 13 */}
            <article id="section-13" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ExternalLink className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 13</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                13. Third-Party Services &amp; External Links
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  The Platform integrates essential infrastructure providers (such as Supabase for database management and
                  Vercel for web hosting and CDN routing) and optional Google OAuth for authentication.
                </p>
                <p>
                  Additionally, our Live Forms and exam hub sections provide convenient hyperlinks to external official
                  government portals (e.g. commission recruitment websites) and social media channels (YouTube, Instagram).
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                  <p>
                    <strong>Independent Operations:</strong> External portals are operated by third parties outside of our control.
                    TaiyariBook does not endorse, guarantee, or assume responsibility for the content, uptime, availability, or
                    security of external websites.
                  </p>
                  <p>
                    <strong>Candidate Due Diligence:</strong> When clicking external recruitment links, you are subject to the
                    terms and privacy policies of those respective third-party websites. Candidates are responsible for completing
                    applications, checking fee transactions, and uploading documents directly on the designated official portals.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 14 */}
            <article id="section-14" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <RefreshCw className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 14</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                14. Accuracy, Availability &amp; Service Changes
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  While our academic editorial team strives for high precision, competitive examination schedules, official
                  notifications, vacancy counts, corrigenda, and cutoffs are subject to frequent changes by conducting commissions.
                </p>
                <p>
                  TaiyariBook does not warrant that all recruitment notices, dates, or question keys are error-free, exhaustive,
                  or instantaneously synchronized with government releases. The Platform is provided on an &ldquo;as-is&rdquo;
                  and &ldquo;as-available&rdquo; basis.
                </p>
                <p className="text-xs text-slate-500">
                  Service disruptions may occasionally occur due to scheduled maintenance, cloud infrastructure updates, or
                  network routing conditions. We reserve the right to modify or temporarily withdraw features without liability.
                </p>
              </div>
            </article>

            {/* SECTION 15 */}
            <article id="section-15" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Award className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 15</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                15. Mock Tests, Scores &amp; Performance Metrics
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Our CBT mock examinations, sectional tests, and topic drills simulate real examination patterns (timers,
                  marking schemes, question navigation palettes) to facilitate focused practice.
                </p>
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 space-y-2">
                  <h3 className="font-bold">Indicative Nature of Analytics:</h3>
                  <ul className="space-y-1.5 list-disc list-inside">
                    <li><strong>Comparative Peer Metrics:</strong> Percentile calculations and comparative ranks generated on your dashboard are calculated solely against fellow TaiyariBook test-takers who attempted that specific test.</li>
                    <li><strong>No Official Government Standing:</strong> TaiyariBook scores and percentiles do not represent, simulate, or guarantee an official All-India Rank (AIR) in any real government examination.</li>
                    <li><strong>No Guarantee of Selection:</strong> High performance on TaiyariBook mock examinations does not assure qualification, selection, job appointment, or passing in the actual examination administered by the conducting authority.</li>
                  </ul>
                </div>
              </div>
            </article>

            {/* SECTION 16 */}
            <article id="section-16" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ShieldAlert className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 16</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                16. Account Suspension &amp; Termination
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Subject to applicable law, TaiyariBook reserves the right to suspend, restrict, or terminate your account
                  or access to the Platform where reasonably necessary to address:
                </p>
                <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm pl-1">
                  <li>Material or repeated violations of these Terms (including scraping, unauthorized extraction, or cheating).</li>
                  <li>Security threats, vulnerability scanning, or unauthorized attempts to access restricted endpoints.</li>
                  <li>Fraudulent, abusive, or unlawful behavior that endangers the Platform or other aspirants.</li>
                  <li>Binding orders or instructions from competent legal or judicial authorities in India.</li>
                </ul>
                <p className="text-xs text-slate-500">
                  Where practical and legally permissible, we endeavor to notify users of account restrictions. You may
                  contact our support desk at <code className="text-slate-800 font-semibold">support@taiyaribook.com</code> to request review of any administrative suspension.
                </p>
              </div>
            </article>

            {/* SECTION 17 */}
            <article id="section-17" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Trash2 className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 17</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                17. Account Deletion Requests
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We respect candidate privacy and your statutory right to data erasure.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-2">
                  <h3 className="font-bold text-slate-900">Current Account Deletion Procedure:</h3>
                  <p>
                    Users may request deletion of their account and associated personal data by contacting{' '}
                    <code className="text-brand-700 font-bold">support@taiyaribook.com</code> from their registered email
                    address, subject to applicable law, legitimate retention requirements, and the Privacy Policy.
                  </p>
                  <p className="text-xs text-slate-500">
                    Upon account deletion, your profile, completed mock attempts, answers, bookmarks, and revision histories
                    are purged (<code className="text-slate-700">ON DELETE CASCADE</code>) in accordance with our documented
                    database schema, while submitted question error reports have personal links uncoupled.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 18 */}
            <article id="section-18" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Shield className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 18</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                18. Disclaimer of Warranties
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Subject to applicable law:
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                  <p>
                    The Platform, including all content, mock examinations, question papers, cutoffs, and educational
                    materials, is provided on an <strong>&ldquo;AS IS&rdquo;</strong> and <strong>&ldquo;AS AVAILABLE&rdquo;</strong> basis
                    without warranty of any kind, whether express, implied, statutory, or otherwise.
                  </p>
                  <p>
                    TaiyariBook expressly disclaims all warranties of merchantability, fitness for a particular academic
                    or commercial purpose, non-infringement, accuracy, uninterrupted service, or error-free operation.
                  </p>
                  <p>
                    We do not warrant that mock test questions will appear on actual examination papers, that calculated
                    scores represent actual examination rankings, or that the service will meet your specific academic expectations.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 19 */}
            <article id="section-19" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Scale className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 19</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                19. Limitation of Liability
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  To the maximum extent permitted under applicable Indian law:
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                  <p>
                    In no event shall TaiyariBook, its operators, staff, or contributors be liable for any indirect,
                    incidental, consequential, special, punitive, or exemplary damages arising out of or in connection with
                    your access to or inability to access the Platform.
                  </p>
                  <p>
                    This includes, without limitation, damages for missed application deadlines, examination failures,
                    non-qualification, loss of data, loss of opportunity, or reliance placed upon examination dates, cutoffs,
                    or provisional answer keys displayed on the Platform.
                  </p>
                  <p>
                    Because the Platform is currently provided free of charge, our total cumulative liability to you for
                    any and all claims arising under these Terms shall not exceed the amount paid by you to TaiyariBook (if any)
                    in the preceding twelve (12) months, or INR 500 (Indian Rupees Five Hundred), whichever is lower, subject
                    to mandatory statutory limits under applicable law.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 20 */}
            <article id="section-20" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 20</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                20. Indemnification
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Subject to applicable law, you agree to defend, indemnify, and hold harmless TaiyariBook, its operators,
                  and contributors from and against any third-party claims, liabilities, damages, losses, and reasonable
                  expenses (including reasonable legal fees) arising out of or reasonably related to:
                </p>
                <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm pl-1">
                  <li>Your willful violation of these Terms or prohibited conduct outlined in Section 9.</li>
                  <li>Your unauthorized extraction, scraping, or commercial dissemination of Platform materials.</li>
                  <li>Your violation of any applicable law or infringement of third-party intellectual property or privacy rights.</li>
                </ul>
              </div>
            </article>

            {/* SECTION 21 */}
            <article id="section-21" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <RefreshCw className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 21</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                21. Changes to These Terms
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We may revise and update these Terms from time to time to reflect platform enhancements, educational feature
                  additions, statutory updates, or security requirements.
                </p>
                <p>
                  When changes are made, the &ldquo;Last Updated&rdquo; date at the top of these Terms will be revised accordingly.
                  For material changes affecting user rights or account obligations, we will provide noticeable notice on the
                  Platform or via your registered email.
                </p>
                <p className="text-xs text-slate-500">
                  Your continued use of TaiyariBook following the posting of updated Terms constitutes your acknowledgment
                  and acceptance of the revised Terms.
                </p>
              </div>
            </article>

            {/* SECTION 22 */}
            <article id="section-22" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Scale className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 22</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                22. Governing Law &amp; Jurisdiction
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  These Terms shall be governed by, interpreted, and construed in accordance with the laws of the Republic of India,
                  without regard to its conflict of law principles.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-800 space-y-1.5">
                  <strong className="font-bold block text-slate-900">Jurisdiction Clause:</strong>
                  <p>
                    Subject to applicable law, matters relating to this document and the operation of the Platform may be
                    addressed through the competent courts/authorities having jurisdiction in Aligarh, Uttar Pradesh, India.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 23 */}
            <article id="section-23" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Mail className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 23</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                23. Contact Information
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  If you have questions, feedback, or require clarification regarding these Terms of Service, please reach out to:
                </p>
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Contact Designation:</span>
                    <span className="sm:col-span-2 text-slate-800 font-semibold">Grievance &amp; Privacy Contact — TaiyariBook</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Support Email:</span>
                    <span className="sm:col-span-2 font-mono text-slate-800">support@taiyaribook.com</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Postal Address:</span>
                    <span className="sm:col-span-2 text-slate-800">Aligarh, Uttar Pradesh – 202002, India</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  We strive to respond to academic and platform queries within 24–48 business hours.
                </p>
              </div>
            </article>

          </main>
        </div>
      </div>
    </div>
  );
}

export default TermsClient;
