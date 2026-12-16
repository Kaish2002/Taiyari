'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Check, 
  ArrowRight, 
  Instagram, 
  Youtube,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';

export const Footer: React.FC = () => {
  const pathname = usePathname();

  // Hide footer inside full examination attempt screen and dedicated onboarding
  if (pathname.includes('/attempt') || pathname === '/onboarding' || pathname.startsWith('/admin')) {
    return null;
  }

  const socialLinks = [
    {
      name: 'Instagram',
      handle: '@taiyaribook',
      url: 'https://www.instagram.com/taiyaribook?igsi=MWVtNDUxaXc1ZXkybw==',
      icon: Instagram,
      color: 'hover:text-pink-400 hover:border-pink-500/40 hover:bg-pink-500/10 text-pink-500',
    },
    {
      name: 'YouTube',
      handle: '@taiyaribook',
      url: 'https://www.youtube.com/@Taiyaribookofficial',
      icon: Youtube,
      color: 'hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10 text-red-500',
    },
  ];

  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 lg:pt-16 pb-24 md:pb-8">
        
        {/* ─────────────────────────────────────────────────────────── */}
        {/* 1. DEDICATED MOBILE COMPACT FOOTER (< 768px / md:hidden)   */}
        {/* ─────────────────────────────────────────────────────────── */}
        <div className="block md:hidden space-y-5 pb-6 border-b border-slate-800/80">
          {/* Brand Header */}
          <div className="space-y-2.5">
            <Link href="/" className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-full overflow-hidden border border-slate-700 bg-white flex items-center justify-center shrink-0">
                <img src="/logo.png" alt="TaiyariBook Logo" width={28} height={28} className="w-full h-full object-cover" />
              </div>
              <div className="flex flex-col">
                <span className="text-base font-black tracking-tight text-white flex items-center gap-1 leading-none">
                  Taiyari <span className="text-brand-400">Book</span>
                </span>
                <span className="text-[8px] uppercase font-bold tracking-widest text-slate-400 mt-0.5">
                  PREPARE • PRACTICE • SUCCEED
                </span>
              </div>
            </Link>
            <p className="text-[11px] text-slate-400 leading-relaxed font-normal">
              Focused preparation for competitive government exams.
            </p>

            {/* Social Buttons */}
            <div className="flex items-center gap-2 pt-0.5">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-900/90 text-[11px] font-semibold text-slate-300 transition-all ${social.color}`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{social.name}</span>
                  </a>
                );
              })}
            </div>
          </div>

          {/* Compact 2-Column Links Grid */}
          <div className="grid grid-cols-2 gap-4 pt-1">
            {/* Column 1: Exams & Practice */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-white uppercase tracking-wider">EXAMS & PRACTICE</h4>
              <ul className="space-y-1 text-[11px] text-slate-400 font-medium">
                <li><Link href="/exams/ssc" className="hover:text-white transition-colors block py-0.5">SSC Exams</Link></li>
                <li><Link href="/exams/upsc" className="hover:text-white transition-colors block py-0.5">UPSC CSE</Link></li>
                <li><Link href="/exams/neet" className="hover:text-white transition-colors block py-0.5">NEET UG</Link></li>
                <li><Link href="/exams/cuet" className="hover:text-white transition-colors block py-0.5">CUET UG</Link></li>
                <li>
                  <Link href="/mock-tests" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                    <span>Mock Tests</span>
                    <span className="text-[9px] text-amber-400/90 font-medium">Soon</span>
                  </Link>
                </li>
                <li>
                  <Link href="/pyqs" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                    <span>Previous Papers</span>
                    <span className="text-[9px] text-amber-400/90 font-medium">Soon</span>
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 2: Tools & Support */}
            <div className="space-y-2">
              <h4 className="text-[10px] font-black text-white uppercase tracking-wider">TOOLS & SUPPORT</h4>
              <ul className="space-y-1 text-[11px] text-slate-400 font-medium">
                <li>
                  <Link href="/live-forms" className="text-white hover:text-rose-300 font-semibold transition-colors flex items-center justify-between py-0.5">
                    <span>Live Govt Forms</span>
                    <span className="text-[8px] bg-rose-950 text-rose-300 border border-rose-800 px-1 py-0.2 rounded font-black uppercase">LIVE</span>
                  </Link>
                </li>
                <li>
                  <Link href="/current-affairs" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                    <span>Current Affairs</span>
                    <span className="text-[9px] text-amber-400/90 font-medium">Soon</span>
                  </Link>
                </li>
                <li>
                  <Link href="/study-material" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                    <span>Study Material</span>
                    <span className="text-[9px] text-amber-400/90 font-medium">Soon</span>
                  </Link>
                </li>
                <li><Link href="/dashboard" className="hover:text-white transition-colors block py-0.5">My Dashboard</Link></li>
                <li><Link href="/bookmarks" className="hover:text-white transition-colors block py-0.5">Saved Questions</Link></li>
                <li><Link href="/support" className="hover:text-white transition-colors block py-0.5">Help & Support</Link></li>
              </ul>
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────────────────────────────── */}
        {/* 2. APPROVED DESKTOP / TABLET FOOTER (>= 768px / UNCHANGED) */}
        {/* ─────────────────────────────────────────────────────────── */}
        <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-10 border-b border-slate-800/80">
          
          {/* COLUMN 1 — BRAND */}
          <div className="space-y-4 lg:pr-4">
            <Link href="/" className="flex items-center space-x-2.5 group">
              <div className="w-9 h-9 rounded-full overflow-hidden shadow-sm border border-slate-700 bg-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <img src="/logo.png" alt="TaiyariBook Logo" width={36} height={36} className="w-full h-full object-cover" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-black tracking-tight text-white flex items-center gap-1 leading-none">
                  Taiyari <span className="text-brand-400">Book</span>
                </span>
                <span className="text-[9px] uppercase font-bold tracking-widest text-slate-400 mt-1">
                  PREPARE • PRACTICE • SUCCEED
                </span>
              </div>
            </Link>

            <p className="text-xs text-slate-400 leading-relaxed font-normal">
              A focused preparation platform for competitive exams, bringing verified PYQs, realistic practice, current affairs, and live recruitment updates together in one place.
            </p>

            {/* Social Buttons (Only in Brand Column) */}
            <div className="pt-1">
              <div className="flex items-center gap-2">
                {socialLinks.map((social) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={social.name}
                      href={social.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900/90 text-xs font-semibold text-slate-300 transition-all ${social.color}`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{social.name}</span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* COLUMN 2 — EXAMS */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">EXAMS</h4>
            <ul className="space-y-2 text-xs text-slate-400 font-medium">
              <li>
                <Link href="/exams/ssc" className="hover:text-white transition-colors block py-0.5">
                  SSC
                </Link>
              </li>
              <li>
                <Link href="/exams?category=banking" className="hover:text-white transition-colors block py-0.5">
                  Banking
                </Link>
              </li>
              <li>
                <Link href="/exams?category=railway" className="hover:text-white transition-colors block py-0.5">
                  Railways
                </Link>
              </li>
              <li>
                <Link href="/exams/upsc" className="hover:text-white transition-colors block py-0.5">
                  UPSC
                </Link>
              </li>
              <li>
                <Link href="/exams?category=state" className="hover:text-white transition-colors block py-0.5">
                  State Exams
                </Link>
              </li>
              <li>
                <Link href="/exams" className="text-brand-400 hover:text-brand-300 font-bold inline-flex items-center gap-1 pt-1 group">
                  <span>View All Exams</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 3 — PRACTICE & RESOURCES */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">PRACTICE & RESOURCES</h4>
            <ul className="space-y-2 text-xs text-slate-400 font-medium">
              <li>
                <Link href="/mock-tests" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                  <span>Mock Tests</span>
                  <span className="text-[9px] text-amber-400/90 font-medium bg-amber-950/50 border border-amber-800/50 px-1.5 py-0.2 rounded">Coming Soon</span>
                </Link>
              </li>
              <li>
                <Link href="/pyqs" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                  <span>Previous Year Questions</span>
                  <span className="text-[9px] text-amber-400/90 font-medium bg-amber-950/50 border border-amber-800/50 px-1.5 py-0.2 rounded">Coming Soon</span>
                </Link>
              </li>
              <li>
                <Link href="/pyqs/practice" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                  <span>Topic Tests</span>
                  <span className="text-[9px] text-amber-400/90 font-medium bg-amber-950/50 border border-amber-800/50 px-1.5 py-0.2 rounded">Coming Soon</span>
                </Link>
              </li>
              <li>
                <Link href="/current-affairs/quiz" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                  <span>Daily Quiz</span>
                  <span className="text-[9px] text-amber-400/90 font-medium bg-amber-950/50 border border-amber-800/50 px-1.5 py-0.2 rounded">Coming Soon</span>
                </Link>
              </li>
              <li>
                <Link href="/current-affairs" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                  <span>Current Affairs</span>
                  <span className="text-[9px] text-amber-400/90 font-medium bg-amber-950/50 border border-amber-800/50 px-1.5 py-0.2 rounded">Coming Soon</span>
                </Link>
              </li>
              <li>
                <Link href="/study-material" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                  <span>Study Material</span>
                  <span className="text-[9px] text-amber-400/90 font-medium bg-amber-950/50 border border-amber-800/50 px-1.5 py-0.2 rounded">Coming Soon</span>
                </Link>
              </li>
              <li>
                <Link href="/revision" className="hover:text-white transition-colors flex items-center justify-between py-0.5">
                  <span>Static GK & Revision Notes</span>
                  <span className="text-[9px] text-amber-400/90 font-medium bg-amber-950/50 border border-amber-800/50 px-1.5 py-0.2 rounded">Coming Soon</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4 — LIVE & SUPPORT */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">LIVE & SUPPORT</h4>
            <ul className="space-y-2 text-xs text-slate-400 font-medium">
              <li>
                <Link href="/live-forms" className="text-white hover:text-rose-300 font-semibold transition-colors flex items-center justify-between py-0.5">
                  <span>Live Government Forms</span>
                  <span className="text-[9px] text-rose-300 font-bold bg-rose-950 border border-rose-800 px-1.5 py-0.2 rounded animate-pulse">LIVE</span>
                </Link>
              </li>
              <li>
                <Link href="/live-forms" className="hover:text-white transition-colors block py-0.5">
                  Recruitment Alerts
                </Link>
              </li>
              <li>
                <Link href="/live-forms" className="hover:text-white transition-colors block py-0.5">
                  Application Deadlines
                </Link>
              </li>
              <li>
                <Link href="/live-forms" className="hover:text-white transition-colors block py-0.5">
                  Exam Calendar
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-white transition-colors block py-0.5">
                  Help & Support
                </Link>
              </li>
              <li>
                <Link href="/support" className="hover:text-white transition-colors block py-0.5">
                  Report an Error
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white transition-colors block py-0.5">
                  My Account
                </Link>
              </li>
              <li>
                <Link href="/bookmarks" className="hover:text-white transition-colors block py-0.5">
                  Saved Bookmarks
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* 3. SUBTLE TRUST STRIP */}
        <div className="py-4 sm:py-5 border-b border-slate-800/60 flex flex-wrap items-center justify-center gap-4 sm:gap-10 text-[11px] sm:text-xs text-slate-400 font-normal">
          <div className="flex items-center space-x-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Verified Content</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Check className="w-3.5 h-3.5 text-brand-400 shrink-0" />
            <span>Exam-Pattern Practice</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Focused Experience</span>
          </div>
        </div>

        {/* 4. LEGAL / BOTTOM BAR */}
        <div className="pt-4 sm:pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] sm:text-xs text-slate-500 gap-3 sm:gap-4 text-center sm:text-left">
          <div>
            <span>© 2026 TaiyariBook. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-6 text-[11px] sm:text-xs text-slate-400">
            <Link href="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <Link href="/disclaimer" className="hover:text-white transition-colors">
              Disclaimer
            </Link>
            <Link href="/support" className="hover:text-white transition-colors">
              Contact
            </Link>
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
