'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Check, 
  ArrowRight, 
  Instagram, 
  Youtube,
  ExternalLink
} from 'lucide-react';

export const Footer: React.FC = () => {
  const pathname = usePathname();

  // Hide footer inside full examination attempt screen and dedicated onboarding
  if (pathname.includes('/attempt') || pathname === '/onboarding') {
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
      handle: '@Taiyaribookofficial',
      url: 'https://www.youtube.com/@Taiyaribookofficial',
      icon: Youtube,
      color: 'hover:text-red-400 hover:border-red-500/40 hover:bg-red-500/10 text-red-500',
    },
  ];

  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-8">
        
        {/* 1. MAIN 4-COLUMN DESKTOP NAVIGATION (2-COL TABLET, 1-COL MOBILE) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10 pb-10 border-b border-slate-800/80">
          
          {/* COLUMN 1 — BRAND */}
          <div className="space-y-4 lg:pr-4">
            <Link href="/" className="flex items-center space-x-2.5 group">
              <div className="w-9 h-9 rounded-full overflow-hidden shadow-sm border border-slate-700 bg-white flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <img src="/logo.png" alt="TaiyariBook Logo" className="w-full h-full object-cover" />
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
                <Link href="/mock-tests" className="hover:text-white transition-colors block py-0.5">
                  Mock Tests
                </Link>
              </li>
              <li>
                <Link href="/pyqs" className="hover:text-white transition-colors block py-0.5">
                  Previous Year Questions
                </Link>
              </li>
              <li>
                <Link href="/pyqs/practice" className="hover:text-white transition-colors block py-0.5">
                  Topic Tests
                </Link>
              </li>
              <li>
                <Link href="/current-affairs/quiz" className="hover:text-white transition-colors block py-0.5">
                  Daily Quiz
                </Link>
              </li>
              <li>
                <Link href="/current-affairs" className="hover:text-white transition-colors block py-0.5">
                  Current Affairs
                </Link>
              </li>
              <li>
                <Link href="/study-material" className="hover:text-white transition-colors block py-0.5">
                  Study Material
                </Link>
              </li>
              <li>
                <Link href="/study-material" className="hover:text-white transition-colors block py-0.5">
                  Static GK & Revision Notes
                </Link>
              </li>
            </ul>
          </div>

          {/* COLUMN 4 — LIVE & SUPPORT */}
          <div className="space-y-3">
            <h4 className="text-xs font-black text-white uppercase tracking-wider">LIVE & SUPPORT</h4>
            <ul className="space-y-2 text-xs text-slate-400 font-medium">
              <li>
                <Link href="/live-forms" className="hover:text-white transition-colors block py-0.5">
                  Live Government Forms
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

        {/* 2. SUBTLE TRUST STRIP (HORIZONTALLY ALIGNED ON DESKTOP) */}
        <div className="py-5 border-b border-slate-800/60 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs text-slate-400 font-normal">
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

        {/* 3. LEGAL / BOTTOM BAR */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <div>
            <span>© 2026 TaiyariBook. All rights reserved.</span>
          </div>

          <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs text-slate-400">
            <Link href="/support?tab=privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/support?tab=terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <Link href="/support?tab=disclaimer" className="hover:text-white transition-colors">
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
