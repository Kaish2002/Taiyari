'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Eye,
  FileText,
  UserCheck,
  AlertTriangle,
  Scale,
  Database,
  Calendar,
  HelpCircle,
  ExternalLink,
  ChevronRight,
  Mail,
  Building2,
  MapPin,
  Clock,
  Sparkles,
  CheckCircle2,
  Trash2,
  AlertCircle,
  Users,
  Server,
  KeyRound,
  FileQuestion,
  RefreshCw,
} from 'lucide-react';

interface TocItem {
  id: string;
  title: string;
  badge?: string;
}

const sections: TocItem[] = [
  { id: 'section-1', title: '1. Privacy Policy & Scope' },
  { id: 'section-2', title: '2. Last Updated & Effective Date' },
  { id: 'section-3', title: '3. Quick Summary' },
  { id: 'section-4', title: '4. Who We Are (Data Fiduciary)' },
  { id: 'section-5', title: '5. What Personal Data We Collect' },
  { id: 'section-6', title: '6. How We Use Personal Data' },
  { id: 'section-7', title: '7. Legal Basis & Grounds for Processing' },
  { id: 'section-8', title: '8. Consent & Consent Withdrawal' },
  { id: 'section-9', title: '9. Children & Minor Users', badge: 'High Priority' },
  { id: 'section-10', title: '10. Educational Personalisation' },
  { id: 'section-11', title: '11. Cookies & Similar Technologies' },
  { id: 'section-12', title: '12. How We Share Personal Data' },
  { id: 'section-13', title: '13. Third-Party Services & Processors' },
  { id: 'section-14', title: '14. Cross-Border Data Processing' },
  { id: 'section-15', title: '15. Data Retention & Storage Limitation' },
  { id: 'section-16', title: '16. Data Security Measures' },
  { id: 'section-17', title: '17. Personal Data Breaches' },
  { id: 'section-18', title: '18. Your Privacy Rights' },
  { id: 'section-19', title: '19. How to Exercise Your Rights' },
  { id: 'section-20', title: '20. Grievance Redressal Mechanism', badge: 'Statutory' },
  { id: 'section-21', title: '21. Account Deletion Process' },
  { id: 'section-22', title: '22. Third-Party Links & External Portals' },
  { id: 'section-23', title: '23. Government & Legal Disclosures' },
  { id: 'section-24', title: '24. Changes to This Privacy Policy' },
  { id: 'section-25', title: '25. Contact Information' },
];

export function PrivacyPolicyClient() {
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
              <ShieldCheck className="w-4 h-4 text-brand-600" />
              <span>Legal & Privacy Disclosure</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              TaiyariBook Privacy Policy
            </h1>

            <p className="text-base sm:text-lg text-slate-600 font-normal max-w-2xl mx-auto leading-relaxed">
              Designed around the Digital Personal Data Protection Act, 2023, the draft DPDP Rules, 2025,
              and the Information Technology Act, 2000.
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
      {/* 2. STATUTORY / PHASED COMPLIANCE NOTICE BANNER             */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-4 sm:p-5 shadow-sm text-amber-900 flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4">
          <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm space-y-1">
            <h2 className="font-bold text-amber-950 text-sm">
              Compliance Status & Phased DPDP Implementation Disclosure
            </h2>
            <p className="text-amber-900/90 leading-relaxed font-normal">
              TaiyariBook is committed to lawful and transparent personal data protection under Indian law.
              We do not make blanket claims of full statutory compliance. This policy clearly distinguishes between
              provisions currently in force under the Information Technology Act, 2000 and applicable IT Rules, provisions
              subject to phased commencement under the Digital Personal Data Protection Act, 2023 (DPDP Act) and DPDP Rules, 2025,
              and security measures currently implemented by TaiyariBook alongside future compliance preparation.
            </p>
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────── */}
      {/* 3. MAIN CONTENT GRID (STICKY TOC + POLICY BODY)            */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* DESKTOP STICKY TABLE OF CONTENTS */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pr-2 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs">
            <div className="pb-3 border-b border-slate-100 mb-3 flex items-center justify-between">
              <h2 className="text-xs font-black tracking-wider uppercase text-slate-400">
                Table of Contents
              </h2>
              <span className="text-[11px] font-semibold text-brand-600 bg-brand-50 px-2 py-0.5 rounded-md">
                25 Sections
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
                    className={`group flex items-center justify-between px-3 py-2 rounded-lg font-medium transition-all ${
                      isActive
                        ? 'bg-brand-50 text-brand-700 font-bold border-l-4 border-brand-600 pl-2.5'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate mr-2">{sec.title}</span>
                    {sec.badge && (
                      <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 shrink-0">
                        {sec.badge}
                      </span>
                    )}
                  </a>
                );
              })}
            </nav>
          </aside>

          {/* POLICY BODY */}
          <main className="lg:col-span-8 space-y-10">

            {/* SECTION 1 */}
            <article id="section-1" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <FileText className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 1</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                1. Privacy Policy & Scope
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  This Privacy Policy governs the collection, processing, storage, and protection of personal data by
                  <strong> TaiyariBook</strong> (&ldquo;TaiyariBook&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;)
                  operating through the website <a href="https://www.taiyaribook.com" className="text-brand-600 hover:underline font-semibold">https://www.taiyaribook.com</a>.
                </p>
                <p>
                  TaiyariBook is an Indian competitive examination preparation platform designed for serious aspirants
                  preparing for national and state-level examinations including NEET UG, UPSC CSE, SSC CGL, CUET UG,
                  Banking, and Railways. This policy applies to all visitors, registered learners, and users of our web
                  application (&ldquo;Data Principals&rdquo; or &ldquo;Users&rdquo;).
                </p>
                <p>
                  By accessing, browsing, registering for an account, or attempting test materials on TaiyariBook, you
                  acknowledge that you have read and understood this Privacy Policy.
                </p>
              </div>
            </article>

            {/* SECTION 2 */}
            <article id="section-2" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Calendar className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 2</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                2. Last Updated & Effective Date
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xs font-bold text-slate-400 uppercase block">Effective Date</span>
                    <span className="text-sm font-semibold text-slate-800">15 September 2026</span>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-xs font-bold text-slate-400 uppercase block">Last Updated Date</span>
                    <span className="text-sm font-semibold text-slate-800">15 September 2026</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  This Privacy Policy is effective as of 15 September 2026 and governs all active and ongoing data processing operations on TaiyariBook.
                </p>
              </div>
            </article>

            {/* SECTION 3 */}
            <article id="section-3" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Sparkles className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 3</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                3. Quick Summary (Executive Overview)
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We believe in total transparency regarding your study data. Here is the brief summary of how your
                  information is treated:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 space-y-1">
                    <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Zero Advertising Trackers</span>
                    </div>
                    <p className="text-xs text-emerald-900/80">
                      We do not deploy Meta Pixel, Google Analytics, ad networks, or behavioral ad brokers.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70 space-y-1">
                    <div className="flex items-center gap-2 text-blue-800 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      <span>Zero Commercial Data Sales</span>
                    </div>
                    <p className="text-xs text-blue-900/80">
                      Your test scores, mock attempts, and profile details are never rented or sold.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-200/70 space-y-1">
                    <div className="flex items-center gap-2 text-purple-800 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4 text-purple-600" />
                      <span>Essential Cookies Only</span>
                    </div>
                    <p className="text-xs text-purple-900/80">
                      Only secure authentication cookies and local caching of your in-progress mock tests are used.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70 space-y-1">
                    <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Minor & Child Data Notice</span>
                    </div>
                    <p className="text-xs text-amber-900/80">
                      We do not currently operate a signup age gate. Read Section 9 for full child data disclosures.
                    </p>
                  </div>
                </div>
              </div>
            </article>

            {/* SECTION 4 */}
            <article id="section-4" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Building2 className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 4</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                4. Who We Are (Data Fiduciary Identity)
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Under the Digital Personal Data Protection Act, 2023, the entity determining the purpose and means
                  of processing your personal data is the <strong>Data Fiduciary</strong>:
                </p>
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Platform / Operating Name:</span>
                    <span className="sm:col-span-2 font-semibold text-slate-800">TaiyariBook</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Platform Brand &amp; Website:</span>
                    <span className="sm:col-span-2 text-slate-800">TaiyariBook (https://www.taiyaribook.com)</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Public Address:</span>
                    <span className="sm:col-span-2 text-slate-800">Aligarh, Uttar Pradesh – 202002, India</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Privacy &amp; Grievance Contact:</span>
                    <span className="sm:col-span-2 text-slate-800">Grievance &amp; Privacy Contact — TaiyariBook</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1 sm:gap-2">
                    <span className="font-bold text-slate-500">Privacy / Grievance Email:</span>
                    <span className="sm:col-span-2 font-mono text-slate-800">support@taiyaribook.com</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  TaiyariBook operates as an independent educational examination preparation platform. References in this policy to &ldquo;TaiyariBook&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;, or &ldquo;our&rdquo; refer to the operators and platform administration of TaiyariBook.
                </p>
              </div>
            </article>

            {/* SECTION 5 */}
            <article id="section-5" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Database className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 5</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                5. What Personal Data We Collect
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We adhere strictly to the data minimisation principle. We only collect personal data directly necessary
                  for account creation, exam practice, CBT simulation, and student assistance. Based on our codebase audit,
                  the specific personal data categories stored in our database comprise:
                </p>

                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Data Category</th>
                        <th className="p-3">Specific Fields Collected</th>
                        <th className="p-3">Purpose & Context</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 bg-white">
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">User Profiles</td>
                        <td className="p-3 font-mono text-slate-600">
                          name, email, avatar_url, role, preferred_language, target_exams[], preparation_level, streak_count, last_active_date, date_of_birth (optional), gender (optional)
                        </td>
                        <td className="p-3 text-slate-600">
                          Account identification, personalized preparation dashboard, daily practice streaks.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Exam Preferences</td>
                        <td className="p-3 font-mono text-slate-600">selected exam IDs</td>
                        <td className="p-3 text-slate-600">
                          Matching relevant syllabus, PYQ feeds, and test series.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Bookmarks</td>
                        <td className="p-3 font-mono text-slate-600">content_type, content_id, metadata</td>
                        <td className="p-3 text-slate-600">
                          Saving questions and study materials for later revision.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Test Attempts & Answers</td>
                        <td className="p-3 font-mono text-slate-600">mock test scores, timings, selected options</td>
                        <td className="p-3 text-slate-600">
                          Real-time CBT mock test evaluation, section analysis, rank estimation.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Question Practice History</td>
                        <td className="p-3 font-mono text-slate-600">
                          question_attempts, correctness, timing, subject/topic/exam associations
                        </td>
                        <td className="p-3 text-slate-600">
                          Tracking practice drill performance and accuracy metrics.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Performance Summary</td>
                        <td className="p-3 font-mono text-slate-600">
                          aggregated accuracy, topic-level scores, weak topic IDs
                        </td>
                        <td className="p-3 text-slate-600">
                          Diagnostic insights to help candidates identify weak areas.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Revision State</td>
                        <td className="p-3 font-mono text-slate-600">spaced-repetition intervals and memory state</td>
                        <td className="p-3 text-slate-600">
                          Scheduling spaced-repetition revision for difficult questions.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Daily Study Plans</td>
                        <td className="p-3 font-mono text-slate-600">daily task completion status</td>
                        <td className="p-3 text-slate-600">
                          Tracking syllabus progress against target exam deadlines.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Support Requests</td>
                        <td className="p-3 font-mono text-slate-600">name, email, query_type, message, admin_notes</td>
                        <td className="p-3 text-slate-600">
                          Student issue resolution and technical support inquiries.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Question Reports</td>
                        <td className="p-3 font-mono text-slate-600">user_id, report_type, error details</td>
                        <td className="p-3 text-slate-600">
                          Community error flagging for question correction and editorial quality.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
                  <strong>Internal Staff & Administrative Data:</strong> Internal staff audit logs (<code className="text-slate-800">admin_activity_logs</code>, <code className="text-slate-800">admin_users</code>) record admin email addresses, role configurations, and audit timestamps. These records are strictly restricted to staff and do not form part of student personal data.
                </div>
              </div>
            </article>

            {/* SECTION 6 */}
            <article id="section-6" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <UserCheck className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 6</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                6. How We Use Personal Data
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-2.5 font-normal">
                <p>We process your personal data solely for the following defined, specified, and legitimate educational purposes:</p>
                <ul className="space-y-2 list-disc list-inside text-xs sm:text-sm pl-1">
                  <li><strong>Account Provision & Authentication:</strong> Creating, maintaining, and securing your profile via password or Google OAuth.</li>
                  <li><strong>Exam Simulation & Scoring:</strong> Recording question choices, calculating percentile scores, timing accuracy, and rendering CBT answer keys.</li>
                  <li><strong>Study Guidance & Spaced Repetition:</strong> Highlighting weak topics and surfacing spaced repetition prompts based on past incorrect attempts.</li>
                  <li><strong>Platform Security:</strong> Detecting suspicious logins, brute-force attempts, automated question scraping, and enforcing role-based permissions.</li>
                  <li><strong>Support & Communication:</strong> Responding to user support inquiries, technical trouble tickets, and question discrepancy reports.</li>
                  <li><strong>Platform Quality:</strong> Aggregated, anonymized performance metrics across test series to calibrate question difficulty indices.</li>
                </ul>
              </div>
            </article>

            {/* SECTION 7 */}
            <article id="section-7" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Scale className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 7</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                7. Legal Basis & Grounds for Processing
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Under Indian law, including Section 4 and Section 7 of the Digital Personal Data Protection Act, 2023,
                  and the Information Technology Act, 2000, we process personal data under the following lawful grounds:
                </p>
                <div className="space-y-3 pt-1">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-slate-900 text-xs sm:text-sm">A. Consent (Section 6, DPDP Act 2023)</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Freely given, specific, informed, and unconditional consent provided by you when registering an account,
                      completing optional onboarding questions (DOB, gender), or submitting a support request.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-slate-900 text-xs sm:text-sm">B. Certain Legitimate Uses (Section 7, DPDP Act 2023)</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      For responding to medical emergencies, safety concerns, enforcing legal rights, or complying with
                      applicable judicial orders and statutory government disclosures under Indian law.
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <h3 className="font-bold text-slate-900 text-xs sm:text-sm">C. Contractual Necessity</h3>
                    <p className="text-xs text-slate-600 mt-1">
                      Processing necessary to deliver requested educational services, evaluate mock test attempts,
                      and maintain persistent study progress across sessions.
                    </p>
                  </div>
                </div>
              </div>
            </article>

            {/* SECTION 8 */}
            <article id="section-8" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <CheckCircle2 className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 8</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                8. Consent & Consent Withdrawal
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Where processing is based on consent, you have the right to withdraw your consent at any time. Under
                  the DPDP Act, withdrawing consent must be as simple as giving it.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  <h3 className="font-bold text-slate-900">How to Withdraw Consent:</h3>
                  <p>
                    You may withdraw consent for optional profile data (such as Date of Birth or Gender) directly
                    by modifying or clearing your profile settings at any time.
                  </p>
                  <p>
                    To withdraw consent for the overall processing of your account data, you may submit a formal
                    withdrawal request to our privacy desk at <code className="text-slate-800 font-semibold">support@taiyaribook.com</code>.
                  </p>
                  <p className="text-slate-500 text-xs">
                    Please note that withdrawing consent for fundamental service data (email/account identifier) will
                    prevent us from continuing to provide account-dependent features, including saved mock test records,
                    bookmarks, and performance summaries.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 9 */}
            <article id="section-9" className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-amber-300/80 shadow-sm space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-amber-500 text-slate-950 font-black text-[10px] uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                Statutory Assessment
              </div>
              <div className="flex items-center gap-2.5 text-amber-600">
                <AlertTriangle className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-amber-700">Section 9</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                9. Children & Minor Users (DPDP Section 9 Compliance Notice)
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p className="font-medium text-slate-800">
                  Because TaiyariBook provides competitive examination prep (e.g. CUET UG, NEET UG, SSC CHSL) that
                  students often take at age 16–18, a significant portion of our candidate community may be individuals
                  under eighteen (18) years of age (&ldquo;children&rdquo; under Section 2(f) of the DPDP Act, 2023).
                </p>

                <div className="p-4 sm:p-5 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-3">
                  <h3 className="font-bold text-amber-950 text-sm flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-amber-700" />
                    <span>Current Technical Reality & Transparent Gaps</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-amber-950/90 list-disc list-inside">
                    <li>
                      <strong>No Signup Age Gate:</strong> Account creation currently requires only an email, password, and name (or Google OAuth). No age gate or mandatory Date of Birth is enforced at initial signup.
                    </li>
                    <li>
                      <strong>Optional Onboarding DOB:</strong> In onboarding, Date of Birth is optional (validated between 10 and 90 years if provided).
                    </li>
                    <li>
                      <strong>No Parental Consent Mechanism Yet:</strong> There is currently no verifiable parental or guardian consent workflow implemented on the platform.
                    </li>
                  </ul>
                </div>

                <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/80 border border-emerald-200 space-y-2">
                  <h3 className="font-bold text-emerald-950 text-sm flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" />
                    <span>Inherent Protective Defaults Already Built Into TaiyariBook</span>
                  </h3>
                  <ul className="space-y-1.5 text-xs text-emerald-950/90 list-disc list-inside">
                    <li>
                      <strong>Prohibition of Behavioral Advertising:</strong> In strict compliance with the spirit of Section 9(3) of the DPDP Act, TaiyariBook does not engage in targeted advertising, behavioral tracking, or profiling directed at minors (or any other user).
                    </li>
                    <li>
                      <strong>No Harmful Processing:</strong> We do not conduct processing that causes detrimental effects on the well-being of a child (Section 9(2)).
                    </li>
                    <li>
                      <strong>Explicit Preferences Only:</strong> Content customization is driven strictly by explicit candidate exam choices (e.g., choosing &ldquo;SSC CGL&rdquo; or &ldquo;NEET UG&rdquo;), never by covert behavioral surveillance.
                    </li>
                  </ul>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">
                  <strong>Roadmap Notice:</strong> As the Central Government formally notifies the commencement of
                  Section 9 and the detailed rules for verifiable parental consent under the DPDP Rules, 2025, TaiyariBook
                  is actively preparing an age-verification and guardian-consent workflow to achieve full statutory compliance.
                </p>
              </div>
            </article>

            {/* SECTION 10 */}
            <article id="section-10" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Sparkles className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 10</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                10. Educational Personalisation vs Behavioral Tracking
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We draw a strict distinction between <em>educational personalization</em> and <em>commercial tracking</em>:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <h3 className="font-bold text-slate-900">What We Do (Educational)</h3>
                    <ul className="space-y-1 list-disc list-inside text-slate-600">
                      <li>Display PYQs and mocks matching your chosen target exam.</li>
                      <li>Highlight topics where your mock test accuracy is low.</li>
                      <li>Schedule spaced repetition for questions you answered incorrectly.</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <h3 className="font-bold text-slate-900">What We Never Do (Commercial)</h3>
                    <ul className="space-y-1 list-disc list-inside text-slate-600">
                      <li>No cross-site tracking across other websites or apps.</li>
                      <li>No inference of psychometric or commercial purchasing profiles.</li>
                      <li>No selling of candidate performance profiles to third-party advertisers.</li>
                    </ul>
                  </div>
                </div>
              </div>
            </article>

            {/* SECTION 11 */}
            <article id="section-11" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Server className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 11</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                11. Cookies & Similar Technologies
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  TaiyariBook uses only <strong>strictly necessary</strong> cookies and local browser storage essential
                  for delivering the application. We do not use third-party advertising or cross-site tracking cookies.
                </p>

                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Item / Key</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Purpose & Function</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 bg-white">
                      <tr>
                        <td className="p-3 font-mono font-semibold text-slate-900">sb-*-auth-token</td>
                        <td className="p-3 text-slate-600">HTTP Cookie (Essential)</td>
                        <td className="p-3 text-slate-600">
                          Maintains your authenticated session securely via Supabase SSR and Next.js middleware.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-semibold text-slate-900">taiyari_target_exam_*</td>
                        <td className="p-3 text-slate-600">Browser localStorage</td>
                        <td className="p-3 text-slate-600">
                          Caches your active target exam selection client-side for rapid page rendering.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-semibold text-slate-900">taiyari_test_attempt_*</td>
                        <td className="p-3 text-slate-600">Browser localStorage</td>
                        <td className="p-3 text-slate-600">
                          Auto-saves unsubmitted test answers locally during a live mock test to protect against accidental browser refreshes.
                        </td>
                      </tr>
                      <tr>
                        <td className="p-3 font-mono font-semibold text-slate-900">taiyari_last_result_*</td>
                        <td className="p-3 text-slate-600">Browser localStorage</td>
                        <td className="p-3 text-slate-600">
                          Temporarily caches your latest scorecard for instant display without re-querying the database.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
                  <strong>Absence of Cookie Banner:</strong> Under applicable privacy standards, strictly necessary
                  session cookies do not require prior consent banners because the service cannot function without them.
                  If any optional analytics or non-essential cookies are introduced in the future, a consent banner
                  will be deployed beforehand.
                </div>
              </div>
            </article>

            {/* SECTION 12 */}
            <article id="section-12" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Users className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 12</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                12. How We Share Personal Data
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  <strong>We do not sell, rent, trade, or commercially transfer personal data.</strong> Your personal data
                  is shared strictly with infrastructure service providers (&ldquo;Data Processors&rdquo;) operating under
                  confidentiality obligations to support platform hosting, database operations, and authentication:
                </p>
                <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm pl-1">
                  <li>Cloud database and authentication provider (Supabase Inc.)</li>
                  <li>Hosting infrastructure and edge distribution (Vercel Inc.)</li>
                  <li>Identity provider where you elect single sign-on (Google LLC)</li>
                  <li>Law enforcement authorities solely when required under binding Indian judicial process.</li>
                </ul>
              </div>
            </article>

            {/* SECTION 13 */}
            <article id="section-13" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Server className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 13</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                13. Third-Party Services & Processors
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Based on a verified codebase audit of all dependencies and network routes, the following third-party
                  services are engaged in platform operations:
                </p>

                <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-100/80 text-slate-700 font-bold border-b border-slate-200">
                      <tr>
                        <th className="p-3">Third-Party Service</th>
                        <th className="p-3">Role / Purpose</th>
                        <th className="p-3">Personal Data Involved</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200/70 bg-white">
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Supabase</td>
                        <td className="p-3 text-slate-600">Database hosting, user authentication, file storage</td>
                        <td className="p-3 text-slate-600">Account profiles, credentials, mock attempts, study records</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Vercel</td>
                        <td className="p-3 text-slate-600">Web application hosting, edge CDN, cookieless page traffic telemetry</td>
                        <td className="p-3 text-slate-600">Technical request logs, IP addresses (aggregated, no user tracking)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Google OAuth</td>
                        <td className="p-3 text-slate-600">Optional single sign-in authentication</td>
                        <td className="p-3 text-slate-600">Name, email, and Google profile picture metadata (only if selected)</td>
                      </tr>
                      <tr>
                        <td className="p-3 font-semibold text-slate-900">Google Gemini / OpenAI</td>
                        <td className="p-3 text-slate-600">
                          <strong>Admin-only OCR:</strong> Digitizing public exam cut-off tables from public PDF notifications
                        </td>
                        <td className="p-3 text-slate-600">
                          <strong className="text-emerald-700">None.</strong> Admin-internal OCR only; no user PII or student data is passed.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
                  <h3 className="font-bold text-slate-900">Services Explicitly Ruled Out:</h3>
                  <p>
                    Our audit confirmed that TaiyariBook <strong>does not</strong> use: Meta (Facebook) Pixel, Google Tag Manager,
                    Google Analytics, Hotjar, Microsoft Clarity, PostHog, Sentry, external email marketing tools (e.g. Mailchimp),
                    WhatsApp Business APIs, or payment gateways (Razorpay, Stripe, etc.). All mock tests and materials
                    are currently accessible without commercial transaction gateways.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 14 */}
            <article id="section-14" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <MapPin className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 14</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                14. Cross-Border Data Processing
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Under Section 16 of the Digital Personal Data Protection Act, 2023, personal data may be transferred
                  outside India for processing unless explicitly restricted or blacklisted by the Central Government.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  <p>
                    TaiyariBook uses cloud services provided by Supabase and Vercel. While these providers utilize global
                    infrastructure networks, data processing agreements require adherence to standard contractual protections,
                    encryption during transit and rest, and strict access controls.
                  </p>
                  <p className="text-xs text-slate-500">
                    <em>Audit Note:</em> Verification of the exact physical cloud region (e.g. AWS Mumbai <code className="text-slate-700 font-mono">ap-south-1</code> vs other regions)
                    is flagged as an active engineering review task. We do not transfer personal data to any foreign jurisdiction
                    restricted by the Government of India.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 15 */}
            <article id="section-15" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Clock className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 15</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                15. Data Retention & Storage Limitation
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  In accordance with the storage limitation principle of the DPDP Act, personal data is retained only
                  for as long as is reasonably necessary to fulfill the educational purposes for which it was collected,
                  or as required by applicable statutory record-keeping obligations.
                </p>
                <div className="space-y-2.5 pt-1 text-xs sm:text-sm">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <strong className="text-slate-900 block mb-1">Active Accounts:</strong>
                    Personal data, mock test records, and revision bookmarks are retained as long as your account remains active
                    so that you can review past scores across multi-year exam cycles.
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <strong className="text-slate-900 block mb-1">Support Records:</strong>
                    Support queries and discrepancy reports are maintained to ensure content quality and audit question corrections.
                    When user accounts are deleted, support requests are dissociated (<code className="text-slate-700 font-mono">ON DELETE SET NULL</code>) and anonymized.
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                    <strong className="text-slate-900 block mb-1">Engineering Roadmap on Retention Schedules:</strong>
                    The platform does not currently run automated scheduled database purge jobs for inactive accounts.
                    Formalizing automated purge windows (e.g. 90-day technical log retention) is part of our scheduled engineering roadmap.
                  </div>
                </div>
              </div>
            </article>

            {/* SECTION 16 */}
            <article id="section-16" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 16</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                16. Data Security Measures
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  In accordance with reasonable security standards under Rule 5 of the Information Technology (Reasonable security
                  practices and procedures and sensitive personal data or information) Rules, 2011, and in preparation for
                  applicable standards under Section 8(5) of the DPDP Act, 2023 as provisions commence, the following are
                  security measures currently implemented by TaiyariBook:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <Lock className="w-4 h-4 text-brand-600" />
                      <span>Row Level Security (RLS)</span>
                    </div>
                    <p className="text-slate-600">
                      Database-level isolation ensures candidates can strictly query only their own profile, attempts, and bookmarks.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <KeyRound className="w-4 h-4 text-brand-600" />
                      <span>Admin MFA / TOTP (AAL2)</span>
                    </div>
                    <p className="text-slate-600">
                      Admin dashboard access mandates multi-factor TOTP authentication enforced via Next.js middleware.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <Shield className="w-4 h-4 text-brand-600" />
                      <span>Role Escalation Guard</span>
                    </div>
                    <p className="text-slate-600">
                      Database trigger <code className="text-slate-700 font-mono">prevent_role_self_escalation</code> blocks unauthorized elevation of privileges.
                    </p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <Lock className="w-4 h-4 text-brand-600" />
                      <span>Encryption in Transit (TLS)</span>
                    </div>
                    <p className="text-slate-600">
                      All web traffic is strictly served over modern HTTPS with automated canonical domain redirects.
                    </p>
                  </div>
                </div>
                <p className="text-xs text-slate-500 italic">
                  Security Disclaimer: While we enforce robust security controls, no internet transmission or electronic
                  storage method is 100% infallible. We continuously monitor and improve our defenses to mitigate emerging risks.
                </p>
              </div>
            </article>

            {/* SECTION 17 */}
            <article id="section-17" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ShieldAlert className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 17</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                17. Personal Data Breaches
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  As the breach notification provisions of the DPDP Act, 2023 commence in phased rollout, in the event of a confirmed personal data breach affecting
                  your data, TaiyariBook will notify the <strong>Data Protection Board of India (DPBI)</strong> and
                  affected Data Principals in the form and manner prescribed by applicable statutory rules.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-2">
                  <h3 className="font-bold text-slate-900">Incident Response Workflow:</h3>
                  <p>
                    Upon detecting an incident, our engineering team executes containment measures, conducts impact
                    assessments, notifies relevant authorities including the Indian Computer Emergency Response Team (CERT-In)
                    under applicable cyber security guidelines, and publishes guidance to candidates regarding protective actions.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 18 */}
            <article id="section-18" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Scale className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 18</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                18. Your Privacy Rights (DPDP Chapter III)
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  As the statutory rights under Chapter III of the Digital Personal Data Protection Act, 2023 commence under the official phased rollout, Data Principals will be entitled to exercise the rights outlined below. TaiyariBook currently facilitates access, correction, and account deletion requests under applicable law and existing platform procedures:
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">1. Right to Access Information (Sec 11):</strong>
                    <span>Obtain a summary of personal data being processed and identity of third-party processors.</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">2. Right to Correction & Updating (Sec 12):</strong>
                    <span>Correct inaccurate or misleading data, complete incomplete records, and update details.</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">3. Right to Erasure (Sec 12):</strong>
                    <span>Request erasure of personal data that is no longer necessary for the specified purpose.</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">4. Right of Grievance Redressal (Sec 13):</strong>
                    <span>Readily accessible means of grievance redressal regarding platform obligations.</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">5. Right to Nominate (Sec 14):</strong>
                    <span>Nominate another individual to exercise your rights in the event of death or incapacity.</span>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                    <strong className="text-slate-900 block font-bold">6. Right to Withdraw Consent:</strong>
                    <span>Withdraw previously provided consent at any time through our documented procedures.</span>
                  </div>
                </div>
              </div>
            </article>

            {/* SECTION 19 */}
            <article id="section-19" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Mail className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 19</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                19. How to Exercise Your Rights
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  To exercise any of your statutory rights, you may contact our designated privacy desk:
                </p>
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Email Address:</span>
                    <span className="sm:col-span-2 font-mono text-slate-800">support@taiyaribook.com</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Subject Line Format:</span>
                    <span className="sm:col-span-2 font-mono text-slate-800">DPDP Rights Request — [Your Name / Account Email]</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Identity Verification:</span>
                    <span className="sm:col-span-2 text-slate-600">Requests must originate from the registered account email to protect against unauthorized disclosures.</span>
                  </div>
                </div>
              </div>
            </article>

            {/* SECTION 20 */}
            <article id="section-20" className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-brand-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Scale className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-brand-600 font-bold">Section 20 (Statutory Redressal)</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                20. Grievance Redressal Mechanism
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  In compliance with the Information Technology Act, 2000, IT (Intermediary Guidelines) Rules, 2021,
                  and the Digital Personal Data Protection Act, 2023, TaiyariBook maintains an official grievance channel.
                </p>
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs sm:text-sm">
                  <h3 className="font-bold text-slate-900 text-sm">Grievance Officer Contact Details:</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Designation / Contact:</span>
                    <span className="sm:col-span-2 text-slate-800">Grievance &amp; Privacy Contact — TaiyariBook</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Official Grievance Email:</span>
                    <span className="sm:col-span-2 font-mono text-slate-800">support@taiyaribook.com</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Postal / Physical Address:</span>
                    <span className="sm:col-span-2 text-slate-800">Aligarh, Uttar Pradesh – 202002, India</span>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <strong className="text-slate-900 font-bold">Redressal Timeline & Escalation:</strong>
                  <p className="text-slate-600">
                    We will acknowledge receipt of your grievance and endeavor to resolve complaints within the period
                    mandated by applicable statutory rules.
                  </p>
                  <p className="text-slate-600">
                    If you do not receive a resolution within the statutory timeframe, or are dissatisfied with the outcome,
                    the <strong>Data Protection Board of India (DPBI)</strong> has been established under the DPDP Act, 2023, and applicable statutory grievance and escalation mechanisms will apply as the relevant provisions commence.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 21 */}
            <article id="section-21" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Trash2 className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 21</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                21. Account Deletion Process
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We respect your right to erasure. When an account is permanently deleted, all personal records
                  in our database cascade automatically per our schema constraints:
                </p>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs sm:text-sm space-y-2">
                  <h3 className="font-bold text-slate-900">What Happens Upon Deletion:</h3>
                  <ul className="space-y-1.5 list-disc list-inside text-xs text-slate-600">
                    <li><strong>Completely Erased (ON DELETE CASCADE):</strong> Your profile, test attempts, individual answers, practice question attempts, bookmarks, revision memory states, and daily study plans are permanently purged from the database.</li>
                    <li><strong>Anonymized (ON DELETE SET NULL):</strong> Any error reports or support inquiries you submitted have your personal user identifier removed, preserving only the technical correction for question quality without linking to your identity.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 space-y-1.5">
                  <strong className="font-bold block">Current Deletion Workflow:</strong>
                  <p>
                    A self-service &ldquo;Delete My Account&rdquo; button is currently undergoing security validation
                    and is slated for upcoming engineering release. Today, you can request account deletion by emailing
                    <code className="text-amber-900 font-bold ml-1">support@taiyaribook.com</code> with the subject
                    &ldquo;Delete My Account&rdquo; from your registered email address.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 22 */}
            <article id="section-22" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ExternalLink className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 22</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                22. Third-Party Links & External Portals
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Our platform provides convenience links to external official government portals (such as SSC, UPSC, NTA,
                  and State PSC application links in our Live Forms section) and social media channels (YouTube, Instagram).
                </p>
                <p className="text-xs text-slate-500">
                  These external sites are operated by independent third parties governed by their own privacy policies.
                  TaiyariBook is not responsible for the privacy practices, content, or security of external websites.
                  Candidates are advised to review the privacy disclosures of government portals before entering sensitive data.
                </p>
              </div>
            </article>

            {/* SECTION 23 */}
            <article id="section-23" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Scale className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 23</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                23. Government & Legal Disclosures
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We may disclose personal data to law enforcement, statutory bodies, or government agencies strictly
                  when legally mandated to do so under:
                </p>
                <ul className="space-y-1.5 list-disc list-inside text-xs sm:text-sm pl-1">
                  <li>Valid court orders or summons issued by an Indian court of competent jurisdiction.</li>
                  <li>Statutory requests under the Code of Criminal Procedure, 1973 (CrPC) / Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS).</li>
                  <li>Directives from the Indian Computer Emergency Response Team (CERT-In) under Section 70B of the IT Act.</li>
                </ul>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1 mt-3">
                  <strong className="text-slate-900 font-bold block">Governing Law &amp; Jurisdiction:</strong>
                  <p className="text-slate-600">
                    Subject to applicable law, matters relating to this Privacy Policy and the operation of the Platform may be addressed through the competent courts/authorities having jurisdiction in Aligarh, Uttar Pradesh, India.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 24 */}
            <article id="section-24" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <RefreshCw className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 24</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                24. Changes to This Privacy Policy
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We may revise this Privacy Policy from time to time to reflect technical improvements, platform updates,
                  or statutory rules notified under the DPDP Act, 2023.
                </p>
                <p>
                  When material changes occur, we will update the &ldquo;Last Updated&rdquo; date at the top of this document
                  and, where legally required, notify registered users via an in-app banner or account notification. Continued
                  use of the platform after the effective date of an updated policy constitutes acknowledgment of the revised terms.
                </p>
              </div>
            </article>

            {/* SECTION 25 */}
            <article id="section-25" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Mail className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 25</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                25. Contact Us
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  For privacy questions, clarification on our DPDP compliance roadmap, or general inquiries:
                </p>
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs sm:text-sm">
                  <div className="flex items-start gap-2.5">
                    <Building2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <span><strong>Platform / Operating Name:</strong> TaiyariBook</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Scale className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <span><strong>Privacy &amp; Grievance Contact:</strong> Grievance &amp; Privacy Contact — TaiyariBook</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <span><strong>Email:</strong> support@taiyaribook.com</span>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                    <span><strong>Address:</strong> Aligarh, Uttar Pradesh – 202002, India</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 pt-2">
                  Candidates with general academic or platform issues may also use our standard{' '}
                  <Link href="/support" className="text-brand-600 hover:underline font-semibold">Help &amp; Support Desk</Link>.
                </p>
              </div>
            </article>

          </main>
        </div>
      </div>
    </div>
  );
}

export default PrivacyPolicyClient;
