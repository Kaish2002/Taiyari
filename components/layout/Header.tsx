'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Search, 
  User, 
  Flame, 
  ShieldCheck, 
  LogOut, 
  Bookmark, 
  BarChart3, 
  Menu, 
  X,
  FileText, 
  Clock, 
  Sparkles, 
  Layers, 
  ChevronDown, 
  FileCheck, 
  BookOpen, 
  HelpCircle, 
  GraduationCap, 
  Calculator,
  Landmark, 
  Train, 
  Shield, 
  Building2, 
  ArrowRight,
  Target,
  Stethoscope,
  Brain,
  Video,
  ClipboardList,
  Star,
  Play,
  Info,
  MessageSquare,
  Zap,
  Flag
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import { OnboardingModal } from '@/components/onboarding/OnboardingModal';
import { ProfileSettingsModal } from '@/components/profile/ProfileSettingsModal';
import { AuthModal } from '@/components/auth/AuthModal';

export const Header: React.FC = () => {
  const pathname = usePathname();
  const router = useRouter();
  const { 
    user,
    profile, 
    isAdmin, 
    logout,
    isOnboardingModalOpen,
    setIsOnboardingModalOpen,
    isProfileModalOpen,
    setIsProfileModalOpen
  } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Dropdown states for desktop
  const [activeDropdown, setActiveDropdown] = useState<'exams' | 'practice' | 'more' | null>(null);
  const dropdownTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Mobile Accordion state
  const [mobileExamsOpen, setMobileExamsOpen] = useState(false);
  const [mobilePracticeOpen, setMobilePracticeOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  // Hide header inside full examination attempt screen and dedicated onboarding
  const isExamAttempt = pathname.includes('/attempt');
  const isOnboarding = pathname === '/onboarding';

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 15);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdowns on route change
  useEffect(() => {
    setActiveDropdown(null);
    setIsProfileMenuOpen(false);
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Safe development-only diagnostic logging
  useEffect(() => {
    if (process.env.NODE_ENV === 'development' && (profile || user)) {
      console.log('[HEADER DIAGNOSTIC: Rendered User]', {
        displayedName: profile?.name || (user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string) || 'Aspirant',
        displayedEmail: profile?.email || user?.email || null,
        profileId: profile?.id || null,
        authUserId: user?.id || null,
        isAdmin,
      });
    }
  }, [profile, user, isAdmin]);

  const handleMouseEnter = (menu: 'exams' | 'practice' | 'more') => {
    if (dropdownTimeoutRef.current) clearTimeout(dropdownTimeoutRef.current);
    setActiveDropdown(menu);
  };

  const handleMouseLeave = () => {
    dropdownTimeoutRef.current = setTimeout(() => {
      setActiveDropdown(null);
    }, 180);
  };

  if (isExamAttempt || isOnboarding) {
    return null;
  }

  // Active status helpers
  const isExamsActive = pathname.startsWith('/exams');
  const isPracticeActive =
    pathname.startsWith('/pyqs') ||
    pathname.startsWith('/practice-sets') ||
    pathname.startsWith('/mock-tests');
  const isLiveFormsActive = pathname.startsWith('/live-forms');
  const isCurrentAffairsActive = pathname.startsWith('/current-affairs');
  const isMoreActive = pathname.startsWith('/study-material') || pathname.startsWith('/support') || pathname.startsWith('/about') || pathname.startsWith('/age-calculator') || pathname.startsWith('/cgpa-calculator');

  // Featured Major Flagship Exams
  const featuredExams = [
    {
      name: 'NEET UG 2026',
      badge: 'Medical',
      badgeColor: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      iconBg: 'bg-emerald-600 shadow-emerald-500/20',
      desc: 'MBBS & BDS Medical Entrance Hub',
      href: '/exams/neet',
      icon: Stethoscope,
    },
    {
      name: 'CUET UG 2026',
      badge: 'Universities',
      badgeColor: 'bg-blue-50 text-blue-700 border-blue-200',
      iconBg: 'bg-blue-600 shadow-blue-500/20',
      desc: 'DU, BHU, JNU Central Admissions',
      href: '/exams/cuet',
      icon: GraduationCap,
    },
    {
      name: 'UPSC CSE 2026',
      badge: 'Civil Services',
      badgeColor: 'bg-amber-50 text-amber-700 border-amber-200',
      iconBg: 'bg-amber-600 shadow-amber-500/20',
      desc: 'IAS, IPS, IFS Prelims & Mains',
      href: '/exams/upsc',
      icon: Landmark,
    },
    {
      name: 'SSC Exams Hub',
      badge: 'Staff Selection',
      badgeColor: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      iconBg: 'bg-indigo-600 shadow-indigo-500/20',
      desc: 'CGL, CHSL, MTS, GD, CPO, JE',
      href: '/exams/ssc',
      icon: Building2,
    },
  ];

  // Exam categories
  const examCategories = [
    { name: 'University Entrances', desc: 'CUET UG, CUET PG, Central Unis', href: '/exams?category=university', icon: GraduationCap },
    { name: 'Civil Services', desc: 'UPSC CSE, IFS, State PCS', href: '/exams?category=civil-services', icon: Landmark },
    { name: 'SSC Exams', desc: 'CGL, CHSL, MTS, CPO, GD', href: '/exams?category=ssc', icon: Building2 },
    { name: 'Medical Entrance', desc: 'NEET UG, AIIMS, Nursing', href: '/exams?category=medical', icon: Stethoscope },
    { name: 'Banking Exams', desc: 'IBPS PO, Clerk, SBI PO, RRB', href: '/exams?category=banking', icon: Building2 },
    { name: 'Railway Exams', desc: 'RRB NTPC, Group D, ALP, JE', href: '/exams?category=railway', icon: Train },
    { name: 'Teaching Exams', desc: 'CTET, State TET, DSSSB, KVS', href: '/exams?category=teaching', icon: GraduationCap },
    { name: 'Defence Exams', desc: 'NDA, CDS, AFCAT, CAPF', href: '/exams?category=defence', icon: Shield },
  ];

  // Practice items
  const practiceItems = [
    { name: 'Previous Year Papers (PYQs)', desc: 'Solved papers & interactive PYQ bank', href: '/pyqs', icon: FileText, color: 'text-indigo-600 bg-indigo-50' },
    { name: 'Practice Sets', desc: 'Curated section & topic practice sets', href: '/practice-sets', icon: Layers, color: 'text-brand-600 bg-brand-50' },
    { name: 'Online Mock Tests', desc: 'Exam-specific CBT live test series', href: '/mock-tests', icon: Clock, color: 'text-amber-600 bg-amber-50' },
    { name: 'Topic-wise Practice', desc: 'Custom drills by exam, section & difficulty', href: '/pyqs/practice', icon: Target, color: 'text-emerald-600 bg-emerald-50' },
    { name: 'Saved / Bookmarked', desc: 'Access saved question papers, MCQs & mocks', href: '/bookmarks', icon: Bookmark, color: 'text-rose-600 bg-rose-50' },
    { name: 'My Performance', desc: 'Analytics, accuracy trends & weak-topic drills', href: '/dashboard', icon: BarChart3, color: 'text-purple-600 bg-purple-50' },
  ];

  // More Resources Dropdown Groups (LEARN, STAY UPDATED, SUPPORT, ABOUT)
  const learnItems = [
    {
      name: 'Study Material',
      desc: 'Books, notes & GK capsules',
      href: '/study-material',
      icon: BookOpen,
      color: 'text-indigo-600 bg-indigo-50',
      badge: 'Coming Soon',
    },
    {
      name: 'Static GK & Revision Notes',
      desc: 'Formulas, one-liners & quick revision',
      href: '/revision',
      icon: Brain,
      color: 'text-purple-600 bg-purple-50',
      badge: 'Coming Soon',
    },
    {
      name: 'Current Affairs',
      desc: 'Daily video & PDF editorial digest',
      href: '/current-affairs',
      icon: Sparkles,
      color: 'text-amber-600 bg-amber-50',
      badge: 'Coming Soon',
    },
    {
      name: 'Daily Quiz',
      desc: '10-minute speed test on daily news',
      href: '/current-affairs/quiz',
      icon: Zap,
      color: 'text-emerald-600 bg-emerald-50',
      badge: 'Coming Soon',
    },
  ];

  const stayUpdatedItems = [
    {
      name: 'Live Government Forms',
      desc: 'Active recruitment alerts & portals',
      href: '/live-forms',
      icon: FileCheck,
      color: 'text-rose-600 bg-rose-50',
      badge: 'LIVE',
    },
    {
      name: 'Exam Calendar',
      desc: 'Application deadlines & exam dates',
      href: '/live-forms',
      icon: Clock,
      color: 'text-blue-600 bg-blue-50',
    },
  ];

  const toolsItems = [
    {
      name: 'Age Calculator',
      desc: 'Calculate exact age & cutoff eligibility',
      href: '/age-calculator',
      icon: Calculator,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      name: 'CGPA Calculator',
      desc: 'Convert CGPA to % and calculate SGPA',
      href: '/cgpa-calculator',
      icon: GraduationCap,
      color: 'text-emerald-600 bg-emerald-50',
    },
  ];

  const supportItems = [
    {
      name: 'Help & Support',
      desc: 'Aspirant desk & query resolution',
      href: '/support',
      icon: HelpCircle,
      color: 'text-brand-600 bg-brand-50',
    },
    {
      name: 'Report an Error',
      desc: 'Found a mistake? Help us improve',
      href: '/support',
      icon: Flag,
      color: 'text-rose-600 bg-rose-50',
    },
  ];

  const aboutItems = [
    {
      name: 'About TaiyariBook',
      desc: 'Our mission, story & platform principles',
      href: '/about',
      icon: Info,
      color: 'text-slate-600 bg-slate-100',
    },
  ];

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-200 ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md shadow-xs border-b border-slate-200/80'
            : 'bg-white border-b border-slate-100'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 sm:h-16 lg:h-20 gap-1.5 sm:gap-4">
            
            {/* 1. Left: Official Brand Logo */}
            <Link href="/" className="flex items-center space-x-1.5 sm:space-x-2.5 group shrink-0 min-w-0">
              <div className="w-7 h-7 sm:w-10 sm:h-10 rounded-full overflow-hidden shadow-sm shadow-brand-500/20 group-hover:scale-105 transition-transform duration-150 border border-slate-100 flex items-center justify-center bg-white shrink-0">
                <img 
                  src="/logo.png" 
                  alt="TaiyariBook Official Logo" 
                  width={40}
                  height={40}
                  className="w-full h-full object-cover rounded-full" 
                />
              </div>
              <div className="flex flex-col">
                <span className="text-sm sm:text-lg lg:text-xl font-black tracking-tight text-slate-900 flex items-center gap-1 leading-none">
                  Taiyari <span className="text-brand-600">Book</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mt-0.5 hidden xl:inline">
                  Prepare • Practice • Succeed
                </span>
              </div>
            </Link>

            {/* 2. Center: Reorganized Desktop Navigation (Spacious & Clean) */}
            <nav className="hidden lg:flex items-center space-x-0.5 xl:space-x-1.5">
              
              {/* --- Dropdown 1: Exams ▾ --- */}
              <div 
                className="relative"
                onMouseEnter={() => handleMouseEnter('exams')}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'exams' ? null : 'exams')}
                  className={`px-2 xl:px-3 py-1.5 xl:py-2 rounded-xl text-xs xl:text-sm font-medium transition-all duration-150 inline-flex items-center gap-1 xl:gap-1.5 select-none ${
                    isExamsActive || activeDropdown === 'exams'
                      ? 'text-brand-600 font-semibold bg-brand-50/80'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100/70'
                  }`}
                >
                  <span>Exams</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${activeDropdown === 'exams' ? 'rotate-180 text-brand-600' : ''}`} />
                </button>

                {/* Dropdown Popover */}
                {activeDropdown === 'exams' && (
                  <div className="absolute top-full left-0 mt-1 w-[460px] bg-white rounded-2xl shadow-xl border border-slate-100 p-3 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                    
                    {/* Featured Major Flagship Exams (Grid of 4) */}
                    <div className="mb-3">
                      <div className="px-2 py-1 flex items-center justify-between mb-1.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600 flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
                          Flagship Examination Hubs
                        </span>
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Interactive Portals
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {featuredExams.map((fExam) => {
                          const Icon = fExam.icon;
                          const isCurrentActive = pathname === fExam.href;
                          return (
                            <Link
                              key={fExam.name}
                              href={fExam.href}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl transition-all duration-150 group border ${
                                isCurrentActive
                                  ? 'bg-slate-50 border-brand-300 shadow-xs ring-1 ring-brand-400/20'
                                  : 'bg-slate-50/60 hover:bg-slate-50 border-slate-200/80 hover:border-brand-200 hover:shadow-xs'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg ${fExam.iconBg} text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-1">
                                  <span className="text-xs font-bold text-slate-900 group-hover:text-brand-600 transition-colors truncate">
                                    {fExam.name}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-500 line-clamp-1">
                                  {fExam.desc}
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    <div className="px-2 py-1 border-t border-slate-100 mb-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Explore All Categories
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1 max-h-48 overflow-y-auto pr-0.5 scrollbar-thin">
                      {examCategories.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-center space-x-2.5 p-1.5 rounded-lg hover:bg-slate-50 transition-colors group"
                          >
                            <div className="w-6 h-6 rounded-md bg-slate-100 group-hover:bg-brand-50 text-slate-600 group-hover:text-brand-600 flex items-center justify-center shrink-0 transition-colors">
                              <Icon className="w-3 h-3" />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-semibold text-slate-800 group-hover:text-brand-600 transition-colors truncate">
                                {item.name}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>

                    <div className="mt-1 pt-2 border-t border-slate-100 px-1 pb-0.5">
                      <Link
                        href="/exams"
                        className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center justify-between p-1.5 rounded-lg hover:bg-brand-50/60 transition-colors"
                      >
                        <span>Explore Full Exam Catalog & Live Forms</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* --- Dropdown 2: Practice ▾ --- */}
              <div 
                className="relative"
                onMouseEnter={() => handleMouseEnter('practice')}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'practice' ? null : 'practice')}
                  className={`px-2 xl:px-3 py-1.5 xl:py-2 rounded-xl text-xs xl:text-sm font-medium transition-all duration-150 inline-flex items-center gap-1 xl:gap-1.5 select-none ${
                    isPracticeActive || activeDropdown === 'practice'
                      ? 'text-brand-600 font-semibold bg-brand-50/80'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100/70'
                  }`}
                >
                  <span>Practice</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${activeDropdown === 'practice' ? 'rotate-180 text-brand-600' : ''}`} />
                </button>

                {/* Dropdown Popover */}
                {activeDropdown === 'practice' && (
                  <div className="absolute top-full left-0 mt-1 w-80 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Practice Hub & Tests
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-0.5">
                      {practiceItems.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-center space-x-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors group"
                          >
                            <div className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center shrink-0`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-bold text-slate-800 group-hover:text-brand-600 transition-colors">
                                  {item.name}
                                </span>
                                {(item as any).badge && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0 leading-tight">
                                    {(item as any).badge}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11px] text-slate-400 line-clamp-1">
                                {item.desc}
                              </span>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                    <div className="mt-1 pt-2 border-t border-slate-100 px-2 pb-1">
                      <Link
                        href="/dashboard"
                        className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center justify-between p-1.5 rounded-lg hover:bg-brand-50/60 transition-colors"
                      >
                        <span>View Performance Dashboard</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* --- Item 3: Live Forms (Direct Visible with LIVE Pill) --- */}
              <Link
                href="/live-forms"
                className={`px-2 xl:px-3 py-1.5 xl:py-2 rounded-xl text-xs xl:text-sm font-medium transition-all duration-150 inline-flex items-center gap-1 xl:gap-1.5 whitespace-nowrap select-none ${
                  isLiveFormsActive
                    ? 'text-brand-600 font-semibold bg-brand-50/80 border border-brand-200/60'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100/70'
                }`}
              >
                <span>Live Forms</span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200/90 text-[9px] font-black uppercase leading-none shrink-0 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" />
                  <span>LIVE</span>
                </span>
              </Link>

              {/* --- Item 4: Current Affairs (Direct Visible) --- */}
              <Link
                href="/current-affairs"
                className={`px-2 xl:px-3 py-1.5 xl:py-2 rounded-xl text-xs xl:text-sm font-medium transition-all duration-150 inline-flex items-center gap-1 xl:gap-1.5 whitespace-nowrap select-none ${
                  isCurrentAffairsActive
                    ? 'text-brand-600 font-semibold bg-brand-50/80 border border-brand-200/60'
                    : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100/70'
                }`}
              >
                <span>Current Affairs</span>
              </Link>

              {/* --- Dropdown 5: More Resources ▾ --- */}
              <div 
                className="relative"
                onMouseEnter={() => handleMouseEnter('more')}
                onMouseLeave={handleMouseLeave}
              >
                <button
                  onClick={() => setActiveDropdown(activeDropdown === 'more' ? null : 'more')}
                  className={`px-2 xl:px-3 py-1.5 xl:py-2 rounded-xl text-xs xl:text-sm font-medium transition-all duration-150 inline-flex items-center gap-1 xl:gap-1.5 select-none ${
                    isMoreActive || activeDropdown === 'more'
                      ? 'text-brand-600 font-semibold bg-brand-50/80'
                      : 'text-slate-700 hover:text-slate-950 hover:bg-slate-100/70'
                  }`}
                >
                  <span>More Resources</span>
                  <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${activeDropdown === 'more' ? 'rotate-180 text-brand-600' : ''}`} />
                </button>

                {/* Dropdown Popover */}
                {activeDropdown === 'more' && (
                  <div className="absolute top-full right-0 mt-1 w-96 bg-white rounded-2xl shadow-xl border border-slate-100 p-3 z-50 animate-in fade-in slide-in-from-top-1 duration-150 max-h-[85vh] overflow-y-auto">
                    
                    {/* SECTION 1: LEARN */}
                    <div className="mb-2">
                      <div className="px-2 py-1 flex items-center justify-between mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600 flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Learn</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-1">
                        {learnItems.map((item) => {
                          const Icon = item.icon;
                          const isCurrentActive = pathname === item.href;
                          return (
                            <Link
                              key={item.name}
                              href={item.href}
                              className={`flex items-start space-x-3 p-2 rounded-xl transition-colors group ${
                                isCurrentActive ? 'bg-brand-50/70 text-brand-700' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-xs font-bold transition-colors truncate ${
                                    isCurrentActive ? 'text-brand-700' : 'text-slate-900 group-hover:text-brand-600'
                                  }`}>
                                    {item.name}
                                  </span>
                                  {(item as any).badge === 'LIVE' ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-rose-50 text-rose-600 border border-rose-200/90 text-[8px] font-black uppercase leading-tight shrink-0 shadow-2xs">
                                      <span className="w-1 h-1 rounded-full bg-rose-500 animate-pulse" />
                                      <span>LIVE</span>
                                    </span>
                                  ) : (item as any).badge ? (
                                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0 leading-tight">
                                      {(item as any).badge}
                                    </span>
                                  ) : null}
                                </div>
                                <span className="text-[11px] text-slate-500 line-clamp-1">
                                  {item.desc}
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    {/* SECTION 2: STAY UPDATED */}
                    <div className="pt-2 border-t border-slate-100 mb-2">
                      <div className="px-2 py-1 flex items-center justify-between mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>Stay Updated</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-1">
                        {stayUpdatedItems.map((item) => {
                          const Icon = item.icon;
                          const isCurrentActive = pathname === item.href;
                          return (
                            <Link
                              key={item.name}
                              href={item.href}
                              className={`flex items-start space-x-3 p-2 rounded-xl transition-colors group ${
                                isCurrentActive ? 'bg-brand-50/70 text-brand-700' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span className={`text-xs font-bold transition-colors truncate ${
                                    isCurrentActive ? 'text-brand-700' : 'text-slate-900 group-hover:text-brand-600'
                                  }`}>
                                    {item.name}
                                  </span>
                                  {(item as any).badge === 'LIVE' ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-rose-50 text-rose-600 border border-rose-200/90 text-[8px] font-black uppercase leading-tight shrink-0 shadow-2xs">
                                      <span className="w-1 h-1 rounded-full bg-rose-500 animate-pulse" />
                                      <span>LIVE</span>
                                    </span>
                                  ) : (item as any).badge ? (
                                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0 leading-tight">
                                      {(item as any).badge}
                                    </span>
                                  ) : null}
                                </div>
                                <span className="text-[11px] text-slate-500 line-clamp-1">
                                  {item.desc}
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    {/* SECTION: TOOLS & CALCULATORS */}
                    <div className="pt-2 border-t border-slate-100 mb-2">
                      <div className="px-2 py-1 flex items-center justify-between mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <Calculator className="w-3.5 h-3.5" />
                          <span>Tools & Calculators</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-1">
                        {toolsItems.map((item) => {
                          const Icon = item.icon;
                          const isCurrentActive = pathname === item.href;
                          return (
                            <Link
                              key={item.name}
                              href={item.href}
                              className={`flex items-start space-x-3 p-2 rounded-xl transition-colors group ${
                                isCurrentActive ? 'bg-brand-50/70 text-brand-700' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className={`text-xs font-bold transition-colors truncate ${
                                  isCurrentActive ? 'text-brand-700' : 'text-slate-900 group-hover:text-brand-600'
                                }`}>
                                  {item.name}
                                </span>
                                <span className="text-[11px] text-slate-500 line-clamp-1">
                                  {item.desc}
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    {/* SECTION 3: SUPPORT */}
                    <div className="pt-2 border-t border-slate-100 mb-2">
                      <div className="px-2 py-1 flex items-center justify-between mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <HelpCircle className="w-3.5 h-3.5" />
                          <span>Support</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-1">
                        {supportItems.map((item) => {
                          const Icon = item.icon;
                          const isCurrentActive = pathname === item.href;
                          return (
                            <Link
                              key={item.name}
                              href={item.href}
                              className={`flex items-start space-x-3 p-2 rounded-xl transition-colors group ${
                                isCurrentActive ? 'bg-brand-50/70 text-brand-700' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className={`text-xs font-bold transition-colors truncate ${
                                  isCurrentActive ? 'text-brand-700' : 'text-slate-900 group-hover:text-brand-600'
                                }}`}>
                                  {item.name}
                                </span>
                                <span className="text-[11px] text-slate-500 line-clamp-1">
                                  {item.desc}
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                    {/* SECTION 4: ABOUT */}
                    <div className="pt-2 border-t border-slate-100">
                      <div className="px-2 py-1 flex items-center justify-between mb-1">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                          <Info className="w-3.5 h-3.5" />
                          <span>About</span>
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-1">
                        {aboutItems.map((item) => {
                          const Icon = item.icon;
                          const isCurrentActive = pathname === item.href;
                          return (
                            <Link
                              key={item.name}
                              href={item.href}
                              className={`flex items-start space-x-3 p-2 rounded-xl transition-colors group ${
                                isCurrentActive ? 'bg-brand-50/70 text-brand-700' : 'hover:bg-slate-50'
                              }`}
                            >
                              <div className={`w-8 h-8 rounded-lg ${item.color} flex items-center justify-center shrink-0 mt-0.5 shadow-2xs`}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className={`text-xs font-bold transition-colors truncate ${
                                  isCurrentActive ? 'text-brand-700' : 'text-slate-900 group-hover:text-brand-600'
                                }}`}>
                                  {item.name}
                                </span>
                                <span className="text-[11px] text-slate-500 line-clamp-1">
                                  {item.desc}
                                </span>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    </div>

                  </div>
                )}
              </div>

            </nav>

            {/* 3. Right: Search Button & Authentication Controls */}
            <div className="flex items-center space-x-1.5 sm:space-x-2.5 shrink-0">
              
              {/* Compact Search Trigger Button */}
              <button
                onClick={() => {
                  window.dispatchEvent(new CustomEvent('open-global-command-palette'));
                }}
                className="p-1.5 sm:p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all border border-slate-200/80 hover:border-slate-300 flex items-center space-x-1.5 text-xs font-medium shrink-0"
                title="Search exams, tests, PYQs (⌘K)"
                aria-label="Search"
              >
                <Search className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="hidden xl:inline text-[11px] font-mono text-slate-400">⌘K</span>
              </button>

              {/* User Profile / Auth Actions */}
              {(profile || user) ? (
                <div className="flex items-center space-x-2 shrink-0">
                  {/* Streak Badge */}
                  <Link
                    href="/dashboard"
                    className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-amber-50 border border-amber-200/90 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors shadow-2xs shrink-0"
                    title="Your Daily Preparation Streak"
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-500 fill-amber-500 animate-pulse shrink-0" />
                    <span>{profile?.streak_count ?? 0} {profile?.streak_count === 1 ? 'Day' : 'Days'}</span>
                  </Link>

                  {/* Profile Menu Trigger */}
                  <div className="relative shrink-0">
                    <button
                      onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                      className="flex items-center space-x-2 p-0.5 rounded-full hover:bg-slate-100 border border-slate-200 transition-colors"
                    >
                      <div className="w-8 h-8 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden">
                        {profile?.avatar_url || (user?.user_metadata?.avatar_url as string) || (user?.user_metadata?.picture as string) ? (
                          <img 
                            src={profile?.avatar_url || (user?.user_metadata?.avatar_url as string) || (user?.user_metadata?.picture as string)} 
                            alt={profile?.name || user?.email || 'User'} 
                            className="w-full h-full object-cover" 
                          />
                        ) : (
                          (profile?.name || user?.email || 'U').charAt(0).toUpperCase()
                        )}
                      </div>
                    </button>

                    {/* Profile Dropdown */}
                    {isProfileMenuOpen && (
                      <div 
                        className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
                        onClick={() => setIsProfileMenuOpen(false)}
                      >
                        <div className="px-4 py-3 border-b border-slate-100">
                          <p className="text-sm font-bold text-slate-900">
                            {profile?.name || (user?.user_metadata?.full_name as string) || (user?.user_metadata?.name as string) || 'Aspirant'}
                          </p>
                          <p className="text-xs text-slate-500 truncate">{profile?.email || user?.email}</p>
                          {isAdmin && (
                            <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-brand-700">
                              <ShieldCheck className="w-3 h-3" /> Admin Privileges
                            </span>
                          )}
                        </div>

                        <div className="py-1">
                          <button
                            onClick={() => {
                              setIsProfileMenuOpen(false);
                              setIsProfileModalOpen(true);
                            }}
                            className="w-full text-left flex items-center space-x-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium"
                          >
                            <User className="w-4 h-4 text-slate-400" />
                            <span>Profile & Target Exams</span>
                          </button>
                          <Link
                            href="/dashboard"
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium"
                          >
                            <BarChart3 className="w-4 h-4 text-slate-400" />
                            <span>My Dashboard</span>
                          </Link>
                          <Link
                            href="/bookmarks"
                            className="flex items-center space-x-2 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 font-medium"
                          >
                            <Bookmark className="w-4 h-4 text-slate-400" />
                            <span>Saved Questions & PYQs</span>
                          </Link>

                          {isAdmin && (
                            <Link
                              href="/admin"
                              className="flex items-center space-x-2 px-4 py-2 text-sm text-brand-600 hover:bg-brand-50 font-semibold"
                            >
                              <ShieldCheck className="w-4 h-4 text-brand-600" />
                              <span>Admin Portal</span>
                            </Link>
                          )}
                        </div>

                        <div className="pt-1 border-t border-slate-100">
                          <button
                            onClick={logout}
                            className="w-full text-left flex items-center space-x-2 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 font-medium"
                          >
                            <LogOut className="w-4 h-4 text-rose-500" />
                            <span>Sign Out</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex items-center space-x-1.5 sm:space-x-2 shrink-0">
                  <Link
                    href="/auth/login"
                    className="hidden sm:inline-flex px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-semibold text-slate-700 hover:text-brand-600 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/auth/signup"
                    className="px-2.5 py-1.5 sm:px-4 sm:py-2 text-xs font-bold text-white bg-brand-600 hover:bg-brand-700 rounded-xl shadow-sm shadow-brand-500/20 transition-all"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              {/* Mobile Hamburger Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden p-1.5 sm:p-2 text-slate-600 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors shrink-0"
                aria-label="Toggle navigation menu"
              >
                {isMobileMenuOpen ? <X className="w-5 h-5 sm:w-6 sm:h-6" /> : <Menu className="w-5 h-5 sm:w-6 sm:h-6" />}
              </button>

            </div>
          </div>
        </div>

        {/* 4. Mobile Dropdown Navigation Drawer */}
        {isMobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-4 max-h-[80vh] overflow-y-auto animate-in fade-in slide-in-from-top-1 duration-150 shadow-lg">
            
            {/* Mobile Search Button */}
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                window.dispatchEvent(new CustomEvent('open-global-command-palette'));
              }}
              className="w-full flex items-center space-x-2.5 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-500 text-left"
            >
              <Search className="w-4 h-4 text-slate-400" />
              <span>Search exams, tests, questions...</span>
            </button>

            {/* Mobile Navigation Links */}
            <div className="space-y-1 text-sm font-semibold text-slate-800">
              
              {/* Exams Accordion */}
              <div>
                <button
                  onClick={() => setMobileExamsOpen(!mobileExamsOpen)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center space-x-2.5">
                    <Layers className="w-4 h-4 text-brand-600" />
                    <span>Exams</span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${mobileExamsOpen ? 'rotate-180' : ''}`} />
                </button>
                {mobileExamsOpen && (
                  <div className="pl-9 pr-3 py-1 space-y-1.5 text-xs text-slate-600">
                    <div className="space-y-1 mb-2">
                      {featuredExams.map((fExam) => {
                        const Icon = fExam.icon;
                        return (
                          <Link
                            key={fExam.name}
                            href={fExam.href}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="flex items-center justify-between p-2 rounded-xl bg-slate-50 hover:bg-brand-50 text-slate-900 font-bold border border-slate-200"
                          >
                            <div className="flex items-center space-x-2">
                              <Icon className="w-3.5 h-3.5 text-brand-600" />
                              <span>{fExam.name}</span>
                            </div>
                            <span className={`text-[9px] uppercase px-1.5 py-0.5 rounded font-bold border ${fExam.badgeColor}`}>
                              {fExam.badge}
                            </span>
                          </Link>
                        );
                      })}
                    </div>

                    {examCategories.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="block py-1 hover:text-brand-600"
                      >
                        {item.name}
                      </Link>
                    ))}
                    <Link
                      href="/exams"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block py-1 text-brand-600 font-bold"
                    >
                      View All Exams →
                    </Link>
                  </div>
                )}
              </div>

              {/* Practice Accordion */}
              <div>
                <button
                  onClick={() => setMobilePracticeOpen(!mobilePracticeOpen)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center space-x-2.5">
                    <Clock className="w-4 h-4 text-amber-600" />
                    <span>Practice</span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${mobilePracticeOpen ? 'rotate-180' : ''}`} />
                </button>
                {mobilePracticeOpen && (
                  <div className="pl-9 pr-3 py-1 space-y-1 text-xs text-slate-600">
                    {practiceItems.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className="flex items-center justify-between py-1.5 hover:text-brand-600"
                      >
                        <span>{item.name}</span>
                        {(item as any).badge && (
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200/60">
                            {(item as any).badge}
                          </span>
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Live Forms */}
              <Link
                href="/live-forms"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <FileCheck className="w-4 h-4 text-rose-600" />
                  <span>Live Forms</span>
                </div>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200/90 text-[9px] font-black uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  <span>LIVE</span>
                </span>
              </Link>

              {/* Current Affairs */}
              <Link
                href="/current-affairs"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center space-x-2.5">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  <span>Current Affairs</span>
                </div>
                <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200/60">
                  Coming Soon
                </span>
              </Link>

              {/* More Resources Accordion */}
              <div>
                <button
                  onClick={() => setMobileMoreOpen(!mobileMoreOpen)}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center space-x-2.5">
                    <BookOpen className="w-4 h-4 text-emerald-600" />
                    <span>More Resources</span>
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${mobileMoreOpen ? 'rotate-180' : ''}`} />
                </button>
                {mobileMoreOpen && (
                  <div className="pl-6 pr-3 py-2 space-y-3 text-xs text-slate-600">
                    
                    {/* 1. LEARN */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600 block px-2">
                        Learn
                      </span>
                      {learnItems.map((item) => (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 hover:text-brand-600"
                        >
                          <div className="flex items-center space-x-2">
                            <item.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold">{item.name}</span>
                          </div>
                          {(item as any).badge && (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200/60">
                              {(item as any).badge}
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>

                    {/* 2. STAY UPDATED */}
                    <div className="space-y-1 pt-1 border-t border-slate-100">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block px-2">
                        Stay Updated
                      </span>
                      {stayUpdatedItems.map((item) => (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between p-1.5 rounded-lg hover:bg-slate-50 hover:text-brand-600"
                        >
                          <div className="flex items-center space-x-2">
                            <item.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold">{item.name}</span>
                          </div>
                          {(item as any).badge === 'LIVE' ? (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full bg-rose-50 text-rose-600 border border-rose-200/90 text-[8px] font-black uppercase leading-tight shrink-0 shadow-2xs">
                              <span className="w-1 h-1 rounded-full bg-rose-500 animate-pulse" />
                              <span>LIVE</span>
                            </span>
                          ) : (item as any).badge ? (
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-amber-50 text-amber-700 border border-amber-200/60 shrink-0 leading-tight">
                              {(item as any).badge}
                            </span>
                          ) : null}
                        </Link>
                      ))}
                    </div>

                    {/* TOOLS & CALCULATORS */}
                    <div className="space-y-1 pt-1 border-t border-slate-100">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block px-2">
                        Tools & Calculators
                      </span>
                      {toolsItems.map((item) => (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-slate-50 hover:text-brand-600"
                        >
                          <item.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-semibold">{item.name}</span>
                        </Link>
                      ))}
                    </div>

                    {/* 3. SUPPORT */}
                    <div className="space-y-1 pt-1 border-t border-slate-100">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block px-2">
                        Support
                      </span>
                      {supportItems.map((item) => (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-slate-50 hover:text-brand-600"
                        >
                          <item.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-semibold">{item.name}</span>
                        </Link>
                      ))}
                    </div>

                    {/* 4. ABOUT */}
                    <div className="space-y-1 pt-1 border-t border-slate-100">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block px-2">
                        About
                      </span>
                      {aboutItems.map((item) => (
                        <Link
                          key={item.name}
                          href={item.href}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-slate-50 hover:text-brand-600"
                        >
                          <item.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="font-semibold">{item.name}</span>
                        </Link>
                      ))}
                    </div>

                  </div>
                )}
              </div>

            </div>

            {/* Mobile Auth Bottom Bar */}
            {!(profile || user) && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                <Link
                  href="/auth/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs text-center"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/signup"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-brand-600 text-white font-bold text-xs text-center shadow-sm"
                >
                  Sign Up
                </Link>
              </div>
            )}

          </div>
        )}
      </header>

      {/* Global Post-Signup Onboarding Modal */}
      <OnboardingModal
        isOpen={isOnboardingModalOpen}
        onClose={() => setIsOnboardingModalOpen(false)}
      />

      {/* Global Profile & Personalization Settings Modal */}
      <ProfileSettingsModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />

      {/* Global Auth Popup Modal */}
      <AuthModal />
    </>
  );
};

export default Header;
