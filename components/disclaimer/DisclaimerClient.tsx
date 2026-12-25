'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  Building2,
  HelpCircle,
  FileText,
  Calendar,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  CheckCircle2,
  Scale,
  Award,
  BookOpen,
  Sparkles,
  Bot,
  Mail,
  MapPin,
  FileCheck,
  Info,
} from 'lucide-react';

interface TocItem {
  id: string;
  title: string;
  badge?: string;
}

const sections: TocItem[] = [
  { id: 'section-1', title: '1. Important Notice', badge: 'Crucial' },
  { id: 'section-2', title: '2. Independent Educational Platform' },
  { id: 'section-3', title: '3. No Government Affiliation', badge: 'Non-Affiliation' },
  { id: 'section-4', title: '4. Meaning of "Official" References' },
  { id: 'section-5', title: '5. Exam Notifications & Recruitment Info' },
  { id: 'section-6', title: '6. Eligibility, Vacancies, Fees & Dates' },
  { id: 'section-7', title: '7. Cutoff Data & Historical Benchmarks' },
  { id: 'section-8', title: '8. PYQs, Keys & Historical Materials' },
  { id: 'section-9', title: '9. Mock Tests, Scores & Percentiles' },
  { id: 'section-10', title: '10. Current Affairs & Study Material' },
  { id: 'section-11', title: '11. External Government Portals' },
  { id: 'section-12', title: '12. AI-Assisted Backend Processing' },
  { id: 'section-13', title: '13. Accuracy, Updates & Corrections' },
  { id: 'section-14', title: '14. No Guarantee of Selection' },
  { id: 'section-15', title: '15. Contact & Error Reporting' },
];

export function DisclaimerClient() {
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
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold uppercase tracking-wider shadow-2xs">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Platform Legal &amp; Transparency Notice</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              TaiyariBook Platform Disclaimer
            </h1>

            <p className="text-base sm:text-lg text-slate-600 font-normal max-w-2xl mx-auto leading-relaxed">
              Important disclosures regarding our independent status, absence of government affiliation,
              educational simulations, recruitment information sources, and cutoff references.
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
      {/* 2. MAIN CONTENT: STICKY TOC + CARDS                         */}
      {/* ─────────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* STICKY TOC (DESKTOP) */}
          <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
            <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-3 max-h-[calc(100vh-8rem)] overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">
                  Disclaimer Sections
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  15 Sections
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
                          ? 'bg-amber-50 text-amber-900 font-bold shadow-2xs border border-amber-200/60'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate pr-2">{sec.title}</span>
                      {sec.badge && (
                        <span className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                          sec.badge === 'Crucial'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-blue-100 text-blue-700'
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
                  Found a question or cutoff discrepancy? Let us know at{' '}
                  <a href="mailto:support@taiyaribook.com" className="text-brand-600 font-bold hover:underline">
                    support@taiyaribook.com
                  </a>
                </p>
                <div className="pt-1">
                  <Link
                    href="/terms"
                    className="inline-flex items-center text-brand-600 font-semibold hover:underline"
                  >
                    <span>View Terms of Service</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </Link>
                </div>
                <div>
                  <Link
                    href="/privacy-policy"
                    className="inline-flex items-center text-brand-600 font-semibold hover:underline"
                  >
                    <span>View Privacy Policy</span>
                    <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </Link>
                </div>
              </div>
            </div>
          </aside>

          {/* MAIN ARTICLES CONTAINER */}
          <main className="lg:col-span-8 space-y-8 min-w-0">

            {/* SECTION 1 */}
            <article id="section-1" className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-amber-300 shadow-sm space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-amber-500 text-slate-950 font-black text-[10px] uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                Mandatory Notice
              </div>
              <div className="flex items-center gap-2.5 text-amber-600">
                <AlertTriangle className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-amber-800">Section 1</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                1. Important Notice
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p className="font-semibold text-slate-800">
                  Please read this Disclaimer carefully before accessing, reviewing, or using any educational materials,
                  examination simulations, cutoff archives, or recruitment information on TaiyariBook.
                </p>
                <p>
                  This Disclaimer explains the nature and limitations of the content provided across the Platform. By
                  accessing or continuing to use TaiyariBook (accessible at{' '}
                  <a href="https://www.taiyaribook.com" className="text-brand-600 font-semibold hover:underline">
                    https://www.taiyaribook.com
                  </a>
                  ), you acknowledge and agree to the statements, clarifications, and limitations outlined herein.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
                  <strong className="block font-bold text-slate-900">Complementary Legal Documents:</strong>
                  <p>
                    This Disclaimer should be read in conjunction with our{' '}
                    <Link href="/terms" className="text-brand-600 font-bold hover:underline">
                      Terms of Service
                    </Link>{' '}
                    and our{' '}
                    <Link href="/privacy-policy" className="text-brand-600 font-bold hover:underline">
                      Privacy Policy
                    </Link>
                    .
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
                2. Independent Educational Platform
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  TaiyariBook is an <strong>independent, privately operated educational examination preparation platform</strong>.
                  Our mission is to help candidates organize their preparation, practice past examination papers under timed
                  conditions, track upcoming public recruitment opportunities, and review subject-matter concepts.
                </p>
                <p>
                  All operations, curation, editorial decisions, software features, and content organization are conducted
                  independently by the operators and editorial contributors of TaiyariBook.
                </p>
              </div>
            </article>

            {/* SECTION 3 */}
            <article id="section-3" className="p-6 sm:p-8 rounded-3xl bg-white border-2 border-rose-200 shadow-sm space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-rose-600 text-white font-black text-[10px] uppercase px-3 py-1 rounded-bl-xl tracking-wider">
                Explicit Declaration
              </div>
              <div className="flex items-center gap-2.5 text-rose-600">
                <ShieldAlert className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-rose-700">Section 3</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                3. No Government Affiliation or Endorsement
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/80 border border-rose-200 text-xs sm:text-sm text-rose-950 space-y-2.5">
                  <h3 className="font-black text-sm uppercase tracking-wider text-rose-900 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>Clear Absence of Official Status:</span>
                  </h3>
                  <p>
                    <strong>TaiyariBook is NOT a government website, department, ministry, or public entity.</strong>
                  </p>
                  <p>
                    TaiyariBook is <strong>NOT affiliated with, authorized by, sponsored by, endorsed by, or in any way officially connected with</strong>:
                  </p>
                  <ul className="space-y-1 list-disc list-inside pl-1 text-xs text-rose-900">
                    <li>The Government of India or any State or Union Territory Government;</li>
                    <li>Staff Selection Commission (SSC);</li>
                    <li>Union Public Service Commission (UPSC);</li>
                    <li>National Testing Agency (NTA);</li>
                    <li>Railway Recruitment Boards (RRB) or Indian Railways;</li>
                    <li>Institute of Banking Personnel Selection (IBPS) or State Bank of India (SBI);</li>
                    <li>State Public Service Commissions (such as UPPSC, BPSC, MPPSC, RPSC, MPSC, etc.);</li>
                    <li>Any public recruiting authority, regulatory council, or university examination board.</li>
                  </ul>
                </div>
                <p className="text-xs text-slate-500">
                  Any trademark, logo, emblem, acronym, or official name referenced on the Platform belongs entirely to its
                  respective statutory or administrative owner. References to official bodies are made strictly for nominative,
                  factual, and identification purposes to inform candidates which examination is being discussed.
                </p>
              </div>
            </article>

            {/* SECTION 4 */}
            <article id="section-4" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Info className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 4</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                4. Meaning of &ldquo;Official&rdquo; References in the Platform UI
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Across the Platform interface, candidates may encounter descriptive phrasing such as:
                </p>
                <div className="flex flex-wrap gap-2 pt-1 pb-1">
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold font-mono">&ldquo;Official PYQ&rdquo;</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold font-mono">&ldquo;Official Answer Key&rdquo;</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold font-mono">&ldquo;Official Shift&rdquo;</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold font-mono">&ldquo;Official Cutoff Gazette&rdquo;</span>
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold font-mono">&ldquo;Verified Official Source&rdquo;</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
                  <strong className="font-bold block text-slate-900">What This Terminology Means:</strong>
                  <p>
                    When such terminology appears, it refers strictly and exclusively to the <strong>historical source, provenance, or originating authority</strong> of the public document, question paper, or gazetted notification being cited.
                  </p>
                  <strong className="font-bold block text-rose-900 pt-1">What This Terminology DOES NOT Mean:</strong>
                  <p className="text-rose-900">
                    It does <strong>NOT</strong> mean that TaiyariBook is an official or authorized platform of that authority,
                    nor that the conducting commission has reviewed, certified, or endorsed our digital presentation.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 5 */}
            <article id="section-5" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <FileCheck className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 5</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                5. Exam Notifications &amp; Recruitment Information
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Our Live Forms tracker, exam calendars, and recruitment cards provide information aggregated from
                  publicly available circulars, official employment gazettes, and commission press releases.
                </p>
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 space-y-1.5">
                  <strong className="font-bold block">Subject to Rapid Administrative Revisions:</strong>
                  <p>
                    Government commissions routinely issue corrigenda, date extensions, syllabus adjustments, revised vacancies,
                    and cancellation notices. While our team works to update listings promptly, information displayed on
                    TaiyariBook may occasionally be subject to publication delays or transmission discrepancies.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 6 */}
            <article id="section-6" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Calendar className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 6</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                6. Eligibility, Vacancies, Fees and Deadlines
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Recruitment parameters displayed on the Platform — including age limits, educational qualifications,
                  reservation policies, examination fee deadlines, and application closing times — are summaries compiled
                  for candidate awareness.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 space-y-2">
                  <h3 className="font-bold text-slate-900">Mandatory Aspirant Verification Requirement:</h3>
                  <p>
                    <strong>You must independently verify all critical details directly within the official notification brochure published on the commission&rsquo;s primary portal before:</strong>
                  </p>
                  <ul className="space-y-1 list-disc list-inside pl-1 text-slate-600">
                    <li>Filling out or submitting an online examination application form;</li>
                    <li>Paying an examination or processing fee to any government treasury or commission;</li>
                    <li>Relying on age or qualification eligibility thresholds;</li>
                    <li>Making travel, accommodation, or logistical arrangements for an exam date.</li>
                  </ul>
                  <p className="text-slate-500 pt-1">
                    TaiyariBook accepts no responsibility for candidates missing application windows, paying incorrect fees,
                    or suffering disqualification due to reliance on summarized portal data.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 7 */}
            <article id="section-7" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Scale className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 7</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                7. Cutoff Data &amp; Historical Benchmarks
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Previous-year cutoffs presented in our interactive charts, tables, and gazette archives are
                  <strong>indicative historical reference benchmarks only</strong>.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                  <h3 className="font-bold text-slate-900">Why Historical Cutoffs Do Not Predict Future Cutoffs:</h3>
                  <p>
                    Actual qualifying and admission cutoffs for any upcoming or ongoing recruitment cycle fluctuate significantly
                    based on independent, dynamic factors, including:
                  </p>
                  <ul className="space-y-1 list-disc list-inside pl-1">
                    <li>Total advertised vacancies and post-wise allocations;</li>
                    <li>Overall difficulty level across multiple examination shifts;</li>
                    <li>Official score normalization formulae adopted by the commission;</li>
                    <li>Total candidate turnout and aggregate test-taker performance;</li>
                    <li>Applicable reservation quotas, horizontal reservations, and commission policies.</li>
                  </ul>
                  <p className="text-slate-500 pt-1">
                    Historical cutoffs should never be construed as a guarantee or binding prediction of the marks required
                    to qualify in future examination stages.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 8 */}
            <article id="section-8" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <BookOpen className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 8</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                8. PYQs, Answer Keys and Historical Materials
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Previous Year Questions (PYQs), shift papers, and answer keys are compiled from publicly released candidate
                  response sheets, provisional answer keys, and final official answer keys issued by examination authorities.
                </p>
                <p>
                  Where commissions issue corrigenda, cancel specific questions, or adjust key evaluations following representation
                  windows, discrepancies may occasionally occur during historical digitization. While our team investigates
                  academic reports daily, candidates should refer to official commission final gazettes for ultimate dispute resolution.
                </p>
              </div>
            </article>

            {/* SECTION 9 */}
            <article id="section-9" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Award className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 9</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                9. Mock Tests, Scores and Percentiles
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  All mock examinations, sectional tests, and daily quizzes hosted on TaiyariBook are practice tools
                  modeled upon competitive examination patterns.
                </p>
                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 space-y-1.5">
                  <strong className="font-bold block">Crucial Understanding for Test-Takers:</strong>
                  <ul className="space-y-1.5 list-disc list-inside">
                    <li>Mock test percentiles reflect comparisons strictly against other TaiyariBook candidates.</li>
                    <li>Percentiles and marks on TaiyariBook do not represent an official All-India Rank (AIR).</li>
                    <li>Practicing on the Platform does not guarantee selection, interview shortlisting, or employment in any government department or university.</li>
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
                10. Current Affairs &amp; Educational Content
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Daily current affairs, static GK summaries, formula sheets, and study notes are prepared by our academic
                  team from reputable public news sources, official government press bureaus (such as PIB), and standard textbooks.
                </p>
                <p className="text-xs text-slate-500">
                  This content is intended solely for general academic preparation and awareness. It does not constitute legal,
                  financial, administrative, or career counseling advice.
                </p>
              </div>
            </article>

            {/* SECTION 11 */}
            <article id="section-11" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ExternalLink className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 11</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                11. External Government Portals
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  For aspirant convenience, the Platform provides direct hyperlinks to external websites operated by
                  conducting bodies (such as <code className="text-slate-800">ssc.gov.in</code>, <code className="text-slate-800">upsc.gov.in</code>, <code className="text-slate-800">nta.ac.in</code>, etc.).
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
                  <p>
                    These external websites are operated independently by the respective government entities. TaiyariBook
                    has no control over the availability, server uptime, speed, security, or contents of external portals.
                  </p>
                  <p>
                    TaiyariBook is not responsible for broken external links, gateway failures during government fee payments,
                    or technical errors encountered on third-party application servers.
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 12 */}
            <article id="section-12" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Bot className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 12</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                12. AI-Assisted Backend Processing
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  TaiyariBook may use automated/AI-assisted tools in limited internal workflows, including extraction or
                  structuring of information from published documents. Such processing does not replace human review, and
                  users should verify consequential information against the original official source.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-2">
                  <h3 className="font-bold text-slate-900">Accurate Technical Disclosures:</h3>
                  <ul className="space-y-1.5 list-disc list-inside">
                    <li><strong>Internal Ingestion Only:</strong> Cloud vision APIs (such as Google Gemini or OpenAI) are used strictly on the server-side by administrators to transcribe published cutoff tables and circular screenshots into tabular data.</li>
                    <li><strong>No Student PII Shared:</strong> No candidate personal data, names, emails, mock test responses, or scores are ever transmitted to external AI APIs.</li>
                    <li><strong>Not an AI Chatbot Platform:</strong> TaiyariBook does not deploy dynamic AI tutors or autonomous chatbot generators for student answers; all questions, keys, and solutions are curated records stored in our database.</li>
                  </ul>
                </div>
              </div>
            </article>

            {/* SECTION 13 */}
            <article id="section-13" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <RefreshCw className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 13</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                13. Accuracy, Updates &amp; Corrections
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Despite rigorous academic review, inadvertent errors, typographical mistakes, or transcription inaccuracies
                  may occasionally occur in question text, mathematical formulae, or cutoff values.
                </p>
                <p>
                  TaiyariBook maintains active internal review queues and continually updates content based on aspirant feedback
                  and newly published commission gazettes. However, we do not represent that all content is free from human error.
                </p>
              </div>
            </article>

            {/* SECTION 14 */}
            <article id="section-14" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 14</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                14. No Guarantee of Selection or Outcome
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  Success in competitive examinations depends on individual aptitude, consistent preparation, examination conditions,
                  official evaluation standards, and recruitment vacancy dynamics.
                </p>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-1.5">
                  <p>
                    <strong>TaiyariBook makes no representation, warranty, or guarantee, express or implied, that using the Platform, completing mock test series, reviewing PYQs, or studying our revision materials will result in passing an examination, obtaining a government job, or securing college admission.</strong>
                  </p>
                </div>
              </div>
            </article>

            {/* SECTION 15 */}
            <article id="section-15" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-2xs space-y-4">
              <div className="flex items-center gap-2.5 text-brand-600">
                <Mail className="w-5 h-5" />
                <span className="text-xs font-black uppercase tracking-wider text-slate-400">Section 15</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                15. Contact &amp; Error Reporting
              </h2>
              <div className="text-sm text-slate-600 leading-relaxed space-y-3 font-normal">
                <p>
                  We actively encourage our student community to report any outdated recruitment information, broken links,
                  incorrect cutoff entries, or question discrepancies:
                </p>
                <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Editorial Support Desk:</span>
                    <span className="sm:col-span-2 text-slate-800 font-semibold">Grievance &amp; Privacy Contact — TaiyariBook</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Official Support Email:</span>
                    <span className="sm:col-span-2 font-mono text-slate-800">support@taiyaribook.com</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">Physical Address:</span>
                    <span className="sm:col-span-2 text-slate-800">Aligarh, Uttar Pradesh – 202002, India</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1">
                    <span className="font-bold text-slate-500">In-Test Error Reporting:</span>
                    <span className="sm:col-span-2 text-slate-800">Use the &ldquo;Flag / Report Question&rdquo; button on any test screen.</span>
                  </div>
                </div>
                <div className="pt-2">
                  <p className="text-xs text-slate-500">
                    Subject to applicable law, matters relating to this document and the operation of the Platform may be
                    addressed through the competent courts/authorities having jurisdiction in Aligarh, Uttar Pradesh, India.
                  </p>
                </div>
              </div>
            </article>

          </main>
        </div>
      </div>
    </div>
  );
}

export default DisclaimerClient;
