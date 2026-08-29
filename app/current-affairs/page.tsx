'use client';

import React, { useState, useEffect, useMemo, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { 
  Sparkles, 
  Play, 
  Calendar as CalendarIcon, 
  Layers, 
  Zap, 
  ArrowRight, 
  BookOpen, 
  Share2, 
  Bookmark,
  CheckCircle2,
  Search,
  Filter,
  Download,
  FileText,
  Clock,
  Eye,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Award,
  TrendingUp,
  X,
  Flame,
  Globe,
  Landmark,
  Building2,
  GraduationCap,
  Stethoscope,
  Maximize2,
  RotateCcw
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { CurrentAffairsDay, CurrentAffairsItem } from '@/lib/types';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';
import { useAuth } from '@/lib/context/AuthContext';

const EXAM_FILTERS = ['All', 'UPSC', 'SSC', 'CUET', 'NEET'];

const CATEGORY_FILTERS = [
  'All',
  'Economy & Banking',
  'Defence & Science',
  'National',
  'International',
  'Sports & Awards',
  'Government Schemes',
  'Environment',
  'Appointments',
  'Reports & Indices',
  'Important Days',
];

// Fallback artwork based on category to prevent ANY broken images
const getCategoryArtwork = (category: string) => {
  const c = category?.toLowerCase() || '';
  if (c.includes('economy') || c.includes('bank')) {
    return 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=800&auto=format&fit=crop&q=80';
  }
  if (c.includes('defence') || c.includes('science') || c.includes('space')) {
    return 'https://images.unsplash.com/photo-1517976487522-8356f1a8c983?w=800&auto=format&fit=crop&q=80';
  }
  if (c.includes('scheme') || c.includes('national')) {
    return 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80';
  }
  if (c.includes('sport') || c.includes('award')) {
    return 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80';
  }
  if (c.includes('international') || c.includes('summit')) {
    return 'https://images.unsplash.com/photo-1526778548025-fa2f459cd5c1?w=800&auto=format&fit=crop&q=80';
  }
  return 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=80';
};

function CurrentAffairsHubContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { profile } = useAuth();

  const urlDateParam = searchParams.get('date');

  // Selected Date state (defaults to today or latest published date)
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [selectedDate, setSelectedDate] = useState<string>(urlDateParam || todayStr);

  // Calendar Navigation month/year state
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date(selectedDate));

  // Filter States
  const [selectedExam, setSelectedExam] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [revisionMode, setRevisionMode] = useState<boolean>(false);

  // Data States
  const [allDays, setAllDays] = useState<CurrentAffairsDay[]>([]);
  const [currentDayData, setCurrentDayData] = useState<CurrentAffairsDay | null>(null);
  const [articles, setArticles] = useState<CurrentAffairsItem[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState<boolean>(true);

  // Modals
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  // 1. Fetch all available Current Affairs days metadata
  useEffect(() => {
    const loadDays = async () => {
      setLoading(true);
      try {
        const { data: daysData, error: daysErr } = await supabase
          .from('current_affairs_days')
          .select('*')
          .eq('published', true)
          .order('date', { ascending: false });

        if (daysErr) throw daysErr;

        if (daysData && daysData.length > 0) {
          setAllDays(daysData);

          // If selectedDate is not in daysData (or is today with no data), check if requested urlDateParam or fallback to latest available
          const found = daysData.find((d) => d.date === selectedDate);
          if (found) {
            setCurrentDayData(found);
          } else {
            // Default to latest available day if today not yet published
            const latest = daysData[0];
            setSelectedDate(latest.date);
            setCurrentDayData(latest);
            setCalendarMonth(new Date(latest.date));
          }
        }

        // Load Bookmarks if logged in
        if (profile?.id) {
          const { data: bms } = await supabase
            .from('bookmarks')
            .select('content_id')
            .eq('user_id', profile.id)
            .eq('content_type', 'current_affairs');
          if (bms) setBookmarkedIds(new Set(bms.map((b) => b.content_id)));
        }
      } catch (err) {
        console.error('Error fetching current affairs days:', err);
      } finally {
        setLoading(false);
      }
    };

    loadDays();
  }, [profile?.id]);

  // 2. Fetch Articles for the Selected Date
  useEffect(() => {
    const loadArticles = async () => {
      if (!selectedDate) return;
      try {
        const { data: arts, error } = await supabase
          .from('current_affairs')
          .select('*')
          .eq('published_date', selectedDate)
          .eq('status', 'published')
          .order('created_at', { ascending: true });

        if (error) throw error;
        setArticles(arts || []);
      } catch (err) {
        console.error('Error fetching articles for date:', err);
      }
    };

    loadArticles();

    // Update currentDayData when selectedDate changes
    const matchedDay = allDays.find((d) => d.date === selectedDate);
    setCurrentDayData(matchedDay || null);
  }, [selectedDate, allDays]);

  // Calendar dates with published content lookup set
  const publishedDatesSet = useMemo(() => {
    return new Set(allDays.map((d) => d.date));
  }, [allDays]);

  // Calendar Generator for Current calendarMonth
  const calendarGrid = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 is Sunday
    // Adjust so Monday is 0: (day + 6) % 7
    const startOffset = (firstDayIndex + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    for (let i = 0; i < startOffset; i++) {
      days.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const monthStr = (month + 1).toString().padStart(2, '0');
      const dayStr = d.toString().padStart(2, '0');
      const fullDateStr = `${year}-${monthStr}-${dayStr}`;
      days.push({
        dayNumber: d,
        dateStr: fullDateStr,
        hasContent: publishedDatesSet.has(fullDateStr),
        isFuture: new Date(fullDateStr).getTime() > new Date(todayStr).getTime(),
        isSelected: selectedDate === fullDateStr,
      });
    }
    return days;
  }, [calendarMonth, publishedDatesSet, selectedDate, todayStr]);

  // Quick Date Navigation: Previous / Next Date
  const handlePrevDay = () => {
    const curIndex = allDays.findIndex((d) => d.date === selectedDate);
    if (curIndex !== -1 && curIndex < allDays.length - 1) {
      const prevDate = allDays[curIndex + 1].date;
      setSelectedDate(prevDate);
      setCalendarMonth(new Date(prevDate));
    }
  };

  const handleNextDay = () => {
    const curIndex = allDays.findIndex((d) => d.date === selectedDate);
    if (curIndex > 0) {
      const nextDate = allDays[curIndex - 1].date;
      setSelectedDate(nextDate);
      setCalendarMonth(new Date(nextDate));
    }
  };

  const handleTodayClick = () => {
    const foundToday = allDays.find((d) => d.date === todayStr);
    if (foundToday) {
      setSelectedDate(todayStr);
      setCalendarMonth(new Date(todayStr));
    } else if (allDays.length > 0) {
      setSelectedDate(allDays[0].date);
      setCalendarMonth(new Date(allDays[0].date));
    }
  };

  // Filtered Articles based on Exam, Category, Search
  const filteredArticles = useMemo(() => {
    return articles.filter((art) => {
      // Exam Relevance Filter
      if (selectedExam !== 'All') {
        const tags = art.exam_tags || [];
        const relevance = art.exam_relevance || '';
        const matchTag = tags.includes(selectedExam);
        const matchText = relevance.toLowerCase().includes(selectedExam.toLowerCase());
        if (!matchTag && !matchText) return false;
      }

      // Category Filter
      if (selectedCategory !== 'All') {
        if (!art.category.toLowerCase().includes(selectedCategory.toLowerCase())) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = art.title.toLowerCase().includes(q);
        const matchSummary = (art.summary || '').toLowerCase().includes(q);
        const matchContent = art.content.toLowerCase().includes(q);
        const matchImportance = (art.importance || '').toLowerCase().includes(q);
        if (!matchTitle && !matchSummary && !matchContent && !matchImportance) return false;
      }

      return true;
    });
  }, [articles, selectedExam, selectedCategory, searchQuery]);

  // Bookmark Toggle
  const toggleBookmark = async (art: CurrentAffairsItem) => {
    const isBookmarked = bookmarkedIds.has(art.id);
    const updated = new Set(bookmarkedIds);

    if (isBookmarked) {
      updated.delete(art.id);
      setBookmarkedIds(updated);
      if (profile?.id) {
        await supabase
          .from('bookmarks')
          .delete()
          .eq('user_id', profile.id)
          .eq('content_id', art.id);
      }
    } else {
      updated.add(art.id);
      setBookmarkedIds(updated);
      if (profile?.id) {
        await supabase.from('bookmarks').insert({
          user_id: profile.id,
          content_type: 'current_affairs',
          content_id: art.id,
          metadata: {
            title: art.title,
            category: art.category,
            published_date: art.published_date,
            summary: art.summary,
          },
        });
      }
    }
  };

  // Social Share
  const handleShareDay = () => {
    const shareUrl = `${window.location.origin}/current-affairs?date=${selectedDate}`;
    if (typeof navigator !== 'undefined' && navigator.share) {
      navigator.share({
        title: `TaiyariBook Daily Current Affairs — ${selectedDate}`,
        text: `Watch, read and test yourself with today's exam-focused current affairs on TaiyariBook!`,
        url: shareUrl,
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(shareUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 2000);
    }
  };

  // Format Selected Date nicely (e.g. Friday, 28 August 2026)
  const formattedSelectedDate = useMemo(() => {
    if (!selectedDate) return 'Today';
    const d = new Date(selectedDate);
    if (isNaN(d.getTime())) return selectedDate;
    return d.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }, [selectedDate]);

  const isTodaySelected = selectedDate === todayStr;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* ========================================================================= */}
      {/* 1. PAGE HERO */}
      {/* ========================================================================= */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-12 sm:pb-12 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-purple-600 font-semibold">Daily Current Affairs</span>
          </nav>

          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-purple-50 border border-purple-200/80 text-purple-700 text-xs font-black uppercase tracking-wider shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-purple-600 animate-pulse" />
              <span>UPDATED DAILY</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight">
              Daily Current Affairs
            </h1>
            
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Watch. Read. Revise. Test yourself — with exam-focused current affairs updated every day.
            </p>

            {/* Main Action CTAs */}
            <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
              {currentDayData?.video_url ? (
                <button
                  onClick={() => setActiveVideoUrl(currentDayData.video_url || null)}
                  className="px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs sm:text-sm shadow-md shadow-purple-500/25 transition-all flex items-center space-x-2"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Watch Today&apos;s Current Affairs</span>
                </button>
              ) : (
                <span className="px-5 py-3 rounded-2xl bg-slate-100 text-slate-400 text-xs font-bold">
                  Video coming later today
                </span>
              )}

              <Link
                href={`/current-affairs/quiz?date=${selectedDate}`}
                className="px-5 py-3 rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-xs sm:text-sm shadow-md shadow-amber-500/20 transition-all flex items-center space-x-2"
              >
                <Zap className="w-4 h-4 fill-slate-950" />
                <span>Today&apos;s 10-Question Quiz</span>
              </Link>

              {currentDayData?.pdf_url ? (
                <button
                  onClick={() => setPreviewPdfUrl(currentDayData.pdf_url || null)}
                  className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs sm:text-sm border border-slate-200 transition-colors flex items-center space-x-2"
                >
                  <FileText className="w-4 h-4 text-purple-600" />
                  <span>Download Today&apos;s PDF</span>
                </button>
              ) : (
                <span className="px-4 py-3 rounded-2xl bg-slate-50 text-slate-400 text-xs font-medium border border-slate-100">
                  PDF not published yet
                </span>
              )}
            </div>

          </div>

        </div>
      </section>

      {/* ========================================================================= */}
      {/* 2. TODAY'S CURRENT AFFAIRS — PRIMARY SECTION (VIDEO + PDF + QUIZ) */}
      {/* ========================================================================= */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-10">
        
        {/* Date Banner & Quick Previous/Next Day Switcher */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                {isTodaySelected ? 'TODAY' : 'ARCHIVE DATE'}
              </span>
              <span className="text-emerald-700 font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Verified Exam Content Published</span>
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {formattedSelectedDate}
            </h2>
          </div>

          {/* Quick Date Controls */}
          <div className="flex items-center space-x-2 self-start sm:self-auto">
            <button
              onClick={handlePrevDay}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center space-x-1 transition-colors"
              title="Previous Day"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous Day</span>
            </button>

            <button
              onClick={handleTodayClick}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all ${
                isTodaySelected
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
              }`}
            >
              Today
            </button>

            <button
              onClick={handleNextDay}
              disabled={allDays.findIndex((d) => d.date === selectedDate) <= 0}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed text-slate-700 text-xs font-bold flex items-center space-x-1 transition-colors"
              title="Next Day"
            >
              <span className="hidden sm:inline">Next Day</span>
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              onClick={handleShareDay}
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors ml-1"
              title="Share this date URL"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>

        </div>

        {/* 3 Core Pillars Grid: [ 1. Video Masterclass ] [ 2. Daily PDF ] [ 3. 10-Q Quiz ] */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Card 1: Featured Video Masterclass (Left 6 Cols) */}
          <div className="lg:col-span-6 bg-white rounded-3xl p-6 border border-slate-200/90 shadow-2xs flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-purple-700 flex items-center gap-1.5">
                  <Play className="w-3.5 h-3.5 fill-purple-600" />
                  <span>Daily Video Masterclass</span>
                </span>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  {currentDayData?.video_available ? '✓ Video Available' : 'Coming Later'}
                </span>
              </div>

              {/* Video Thumbnail Canvas */}
              <div 
                onClick={() => currentDayData?.video_url && setActiveVideoUrl(currentDayData.video_url)}
                className={`relative h-56 sm:h-64 rounded-2xl overflow-hidden bg-slate-900 group shadow-inner ${currentDayData?.video_url ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <img
                  src={currentDayData?.video_thumbnail || getCategoryArtwork('news')}
                  alt={currentDayData?.title || 'Daily Current Affairs Video'}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 opacity-85"
                />
                {currentDayData?.video_url && (
                  <div className="absolute inset-0 bg-slate-950/40 flex items-center justify-center group-hover:bg-slate-950/30 transition-colors">
                    <div className="w-14 h-14 rounded-2xl bg-rose-600 group-hover:bg-rose-500 text-white flex items-center justify-center shadow-xl group-hover:scale-110 transition-transform">
                      <Play className="w-7 h-7 fill-white ml-1" />
                    </div>
                  </div>
                )}

                <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/80 text-white font-bold text-[11px] backdrop-blur-md">
                  {currentDayData?.video_duration || '20 min'}
                </span>
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {currentDayData?.title || `Current Affairs — ${formattedSelectedDate}`}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                  {currentDayData?.description || 'Watch complete editorial breakdown of all major national & international events.'}
                </p>
              </div>
            </div>

            {currentDayData?.video_url ? (
              <button
                onClick={() => setActiveVideoUrl(currentDayData.video_url || null)}
                className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-purple-600 text-white font-bold text-xs flex items-center justify-center space-x-2 transition-all shadow-sm"
              >
                <Play className="w-3.5 h-3.5 fill-white" />
                <span>Watch Full Video Masterclass</span>
              </button>
            ) : (
              <div className="w-full py-3 rounded-2xl bg-slate-100 text-slate-400 font-bold text-xs flex items-center justify-center">
                <span>Video Masterclass Scheduled</span>
              </div>
            )}
          </div>

          {/* Right Side Column (6 Cols): [ 2. Daily PDF ] + [ 3. 10-Q Quiz ] */}
          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            
            {/* Card 2: Daily PDF */}
            <div className="bg-white rounded-3xl p-6 border border-slate-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-indigo-700 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Daily Current Affairs PDF</span>
                  </span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    {currentDayData?.pdf_available ? '✓ PDF Available' : 'Not Published'}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-900">
                  {selectedDate} Daily Revision PDF Notes
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Color-coded factual summary, tabular GK comparisons, and exam one-liners ready for rapid revision.
                </p>
              </div>

              {currentDayData?.pdf_url ? (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => setPreviewPdfUrl(currentDayData.pdf_url || null)}
                    className="py-3 rounded-2xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Preview PDF</span>
                  </button>

                  <a
                    href={currentDayData.pdf_url}
                    download={`Current-Affairs-${selectedDate}.pdf`}
                    className="py-3 rounded-2xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center justify-center space-x-1.5 transition-colors shadow-xs"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PDF</span>
                  </a>
                </div>
              ) : (
                <div className="py-2.5 px-4 rounded-xl bg-slate-50 border border-slate-100 text-center text-xs text-slate-400 font-medium">
                  PDF will be published shortly after the editorial review.
                </div>
              )}
            </div>

            {/* Card 3: Daily 10-Question Quiz */}
            <div className="bg-gradient-to-br from-amber-500 to-amber-600 text-slate-950 rounded-3xl p-6 shadow-md flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase text-slate-950 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 fill-slate-950" />
                    <span>Daily 10-Question Quiz</span>
                  </span>
                  <span className="text-xs font-black bg-white/30 text-slate-950 px-2.5 py-0.5 rounded-full">
                    10 Mins • 10 Qs
                  </span>
                </div>

                <h4 className="text-lg font-black text-slate-950">
                  Test Your Retention on {selectedDate}
                </h4>
                <p className="text-xs text-amber-950 font-medium leading-relaxed">
                  Real CBT question format strictly sourced from today&apos;s editorial developments with instant score and analysis.
                </p>
              </div>

              <Link
                href={`/current-affairs/quiz?date=${selectedDate}`}
                className="w-full py-3.5 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-black text-xs text-center flex items-center justify-center space-x-2 transition-all shadow-md"
              >
                <span>Attempt Today&apos;s Quiz Now</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

          </div>

        </div>

        {/* ========================================================================= */}
        {/* 3. CURRENT AFFAIRS CALENDAR (MAJOR FEATURE) */}
        {/* ========================================================================= */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                <CalendarIcon className="w-5 h-5 text-purple-600" />
                <span>Current Affairs Calendar</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Select any date to instantly load its Video Masterclass, PDF, Quiz, and Highlights.
              </p>
            </div>

            {/* Month Navigator */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => {
                  setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
                }}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                title="Previous Month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <span className="px-4 py-1.5 font-bold text-xs sm:text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-xl min-w-[140px] text-center">
                {calendarMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </span>

              <button
                onClick={() => {
                  setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
                }}
                className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                title="Next Month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Calendar Grid */}
          <div className="space-y-2">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 text-center font-extrabold text-[11px] text-slate-400 uppercase tracking-wider py-1">
              <span>Mon</span>
              <span>Tue</span>
              <span>Wed</span>
              <span>Thu</span>
              <span>Fri</span>
              <span>Sat</span>
              <span>Sun</span>
            </div>

            {/* Days Matrix */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {calendarGrid.map((item, idx) => {
                if (!item) {
                  return <div key={`empty-${idx}`} className="h-14 sm:h-16 rounded-2xl bg-slate-50/50" />;
                }

                const { dayNumber, dateStr, hasContent, isFuture, isSelected } = item;

                let cellStyle = 'bg-slate-50 text-slate-700 hover:bg-purple-50 hover:text-purple-900 border-slate-100';
                if (isSelected) {
                  cellStyle = 'bg-purple-600 text-white font-black border-purple-600 ring-2 ring-purple-500/30 shadow-sm';
                } else if (hasContent) {
                  cellStyle = 'bg-purple-50/70 border-purple-200 text-purple-950 font-bold hover:bg-purple-100';
                } else if (isFuture) {
                  cellStyle = 'opacity-30 cursor-not-allowed bg-slate-50 text-slate-400 border-slate-100';
                }

                return (
                  <button
                    key={dateStr}
                    disabled={isFuture}
                    onClick={() => {
                      setSelectedDate(dateStr);
                    }}
                    className={`h-14 sm:h-16 rounded-2xl border p-1.5 sm:p-2 text-left flex flex-col justify-between transition-all ${cellStyle}`}
                  >
                    <span className="text-xs sm:text-sm font-bold block">{dayNumber}</span>
                    {hasContent && (
                      <span className={`text-[10px] flex items-center gap-1 font-semibold ${isSelected ? 'text-amber-300' : 'text-purple-600'}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-amber-300' : 'bg-purple-600'}`} />
                        <span className="hidden sm:inline">Content</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500 pt-3">
              <div className="flex items-center space-x-3">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-600 inline-block" />
                  <span>Published Content</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-slate-300 inline-block" />
                  <span>No Content</span>
                </span>
              </div>

              <span className="font-bold text-purple-700">
                Selected: {selectedDate}
              </span>
            </div>
          </div>
        </section>

        {/* ========================================================================= */}
        {/* 4. TODAY'S HIGHLIGHTS LIST */}
        {/* ========================================================================= */}
        {currentDayData?.highlights && currentDayData.highlights.length > 0 && (
          <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500" />
                <span>Today&apos;s Key Highlights — {selectedDate}</span>
              </h3>
              <button
                onClick={() => setRevisionMode(!revisionMode)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  revisionMode
                    ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                ⚡ {revisionMode ? 'Exit Quick Revision' : 'Quick Revision Mode'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
              {currentDayData.highlights.map((highlight, hidx) => (
                <div key={hidx} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 font-semibold text-slate-800 flex items-start space-x-2.5">
                  <span className="w-5 h-5 rounded-lg bg-purple-100 text-purple-800 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                    {hidx + 1}
                  </span>
                  <span>{highlight.replace(/^\d+\.\s*/, '')}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* 5. QUICK REVISION FACTS & APPOINTMENTS (IF REVISION MODE ACTIVE) */}
        {/* ========================================================================= */}
        {revisionMode && currentDayData?.quick_revision_facts && (
          <section className="bg-amber-50/70 border border-amber-200 rounded-3xl p-6 sm:p-8 space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-amber-200 pb-3">
              <div className="flex items-center space-x-2">
                <Zap className="w-5 h-5 text-amber-600 fill-amber-500" />
                <h3 className="text-base font-black text-amber-950">
                  Quick Revision Fact Capsule — {selectedDate}
                </h3>
              </div>
              <span className="text-[11px] font-bold text-amber-900 bg-amber-200/80 px-2.5 py-0.5 rounded-full">
                High-Yield Recall Facts
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {currentDayData.quick_revision_facts.map((item: any, fidx: number) => (
                <div key={fidx} className="p-3.5 rounded-xl bg-white border border-amber-200 text-amber-950 space-y-1 shadow-2xs">
                  <span className="text-[10px] font-extrabold uppercase text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                    {item.category}
                  </span>
                  <p className="font-bold text-slate-900">{item.fact}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* 6. TODAY'S IMPORTANT UPDATES & EXAM RELEVANCE FILTERS */}
        {/* ========================================================================= */}
        <section className="space-y-6">
          
          {/* Header & Filter Bar */}
          <div className="bg-white rounded-3xl p-5 sm:p-6 border border-slate-200/90 shadow-2xs space-y-4">
            
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-black text-slate-900">
                  Today&apos;s Important Updates & Analyses
                </h3>
                <p className="text-xs text-slate-500">
                  Concise, exam-relevant coverage for {formattedSelectedDate}.
                </p>
              </div>

              {/* Search Box */}
              <div className="relative w-full md:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search topic, scheme, organization..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
              </div>
            </div>

            {/* Row 1: Prepare For Exam Badges */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500 mr-2 flex items-center gap-1">
                <Award className="w-3.5 h-3.5 text-purple-600" />
                <span>Prepare For:</span>
              </span>
              {EXAM_FILTERS.map((ex) => (
                <button
                  key={ex}
                  onClick={() => setSelectedExam(ex)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedExam === ex
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {ex === 'All' ? 'All Target Exams' : ex}
                </button>
              ))}
            </div>

            {/* Row 2: Category Filter Tabs */}
            <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none text-xs">
              {CATEGORY_FILTERS.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
                    selectedCategory === cat
                      ? 'bg-purple-600 text-white shadow-xs'
                      : 'bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {cat === 'All' ? 'All Categories' : cat}
                </button>
              ))}
            </div>

          </div>

          {/* Articles Feed Grid */}
          {loading ? (
            <div className="py-20 text-center text-slate-400 space-y-3">
              <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-bold">Loading verified daily updates...</p>
            </div>
          ) : filteredArticles.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredArticles.map((art) => {
                const isSaved = bookmarkedIds.has(art.id);

                return (
                  <div
                    key={art.id}
                    className="p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-purple-300 hover:shadow-xl transition-all flex flex-col justify-between space-y-4 group"
                  >
                    <div className="space-y-3.5">
                      
                      {/* Media Image with Category Fallback */}
                      <div className="relative h-44 rounded-2xl overflow-hidden bg-slate-100">
                        <img
                          src={art.thumbnail_url || getCategoryArtwork(art.category)}
                          alt={art.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            // Automatically swap broken images with category fallback
                            (e.target as HTMLImageElement).src = getCategoryArtwork(art.category);
                          }}
                        />
                        {art.youtube_url && (
                          <div 
                            onClick={() => setActiveVideoUrl(art.youtube_url || null)}
                            className="absolute inset-0 bg-slate-950/20 flex items-center justify-center cursor-pointer hover:bg-slate-950/30 transition-colors"
                          >
                            <div className="w-10 h-10 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                              <Play className="w-4 h-4 fill-white ml-0.5" />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Category & Exam Relevance Badges */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                          {art.category}
                        </span>

                        <div className="flex items-center space-x-1.5">
                          {art.exam_tags?.map((tag) => (
                            <span key={tag} className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-800">
                              {tag}
                            </span>
                          ))}
                          <button
                            onClick={() => toggleBookmark(art)}
                            className="p-1 text-slate-400 hover:text-purple-600 transition-colors"
                            title={isSaved ? 'Remove from Saved' : 'Save Article'}
                          >
                            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-purple-600 text-purple-600' : ''}`} />
                          </button>
                        </div>
                      </div>

                      {/* Title */}
                      <h4 className="text-base font-bold text-slate-900 group-hover:text-purple-700 transition-colors leading-snug line-clamp-2">
                        <Link href={`/current-affairs/${art.slug}`}>
                          {art.title}
                        </Link>
                      </h4>

                      {/* Summary */}
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                        {art.summary || art.content}
                      </p>

                      {/* Why Important / Exam Context */}
                      {art.importance && (
                        <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-950 font-medium">
                          <strong>Why It Matters:</strong> {art.importance}
                        </div>
                      )}

                    </div>

                    {/* Footer / Read More */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-400 truncate max-w-[150px]">
                        {art.source || 'PIB / The Hindu'}
                      </span>

                      <Link
                        href={`/current-affairs/${art.slug}`}
                        className="font-bold text-purple-600 hover:text-purple-800 flex items-center space-x-1"
                      >
                        <span>Read Full Analysis</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </Link>
                    </div>

                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-3 max-w-md mx-auto">
              <Sparkles className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-base font-bold text-slate-800">No updates matching selection</h4>
              <p className="text-xs text-slate-400">Try switching your exam or category filter.</p>
              <button
                onClick={() => {
                  setSelectedExam('All');
                  setSelectedCategory('All');
                  setSearchQuery('');
                }}
                className="px-4 py-2 bg-purple-600 text-white rounded-xl text-xs font-bold"
              >
                Reset Filters
              </button>
            </div>
          )}

        </section>

        {/* ========================================================================= */}
        {/* 7. REVISION CAPSULES (WEEKLY & MONTHLY) */}
        {/* ========================================================================= */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs space-y-6">
          <div>
            <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-purple-600" />
              <span>Current Affairs Revision Capsules</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Comprehensive weekly PDF digests and monthly PDF capsules aggregated for rapid revision.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            
            {/* Weekly Capsule 1 */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                  Weekly Capsule
                </span>
                <h5 className="text-xs font-bold text-slate-900">August 2026 — Week 4</h5>
                <p className="text-[11px] text-slate-500">22 Aug to 28 Aug 2026 coverage</p>
              </div>
              <Link
                href="/study-material"
                className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs text-center flex items-center justify-center space-x-1 shadow-2xs"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>View in Library</span>
              </Link>
            </div>

            {/* Weekly Capsule 2 */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-purple-100 text-purple-800">
                  Weekly Capsule
                </span>
                <h5 className="text-xs font-bold text-slate-900">August 2026 — Week 3</h5>
                <p className="text-[11px] text-slate-500">15 Aug to 21 Aug 2026 coverage</p>
              </div>
              <Link
                href="/study-material"
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-purple-600 text-white font-bold text-xs text-center flex items-center justify-center space-x-1 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>View in Library</span>
              </Link>
            </div>

            {/* Monthly Capsule August */}
            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-900">
                  Monthly Master Capsule
                </span>
                <h5 className="text-xs font-bold text-slate-900">August 2026 Complete Digest</h5>
                <p className="text-[11px] text-slate-500">Full month 300+ MCQs & key tables</p>
              </div>
              <Link
                href="/study-material"
                className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs text-center flex items-center justify-center space-x-1 shadow-2xs"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>View in Library</span>
              </Link>
            </div>

            {/* Monthly Capsule July */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 flex flex-col justify-between">
              <div className="space-y-1">
                <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                  Previous Month
                </span>
                <h5 className="text-xs font-bold text-slate-900">July 2026 Complete Digest</h5>
                <p className="text-[11px] text-slate-500">All India verified compilation</p>
              </div>
              <Link
                href="/study-material"
                className="w-full py-2 rounded-xl bg-slate-900 hover:bg-purple-600 text-white font-bold text-xs text-center flex items-center justify-center space-x-1 transition-colors"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>View in Library</span>
              </Link>
            </div>

          </div>
        </section>

      </main>

      {/* ========================================================================= */}
      {/* 8. EMBEDDED VIDEO MODAL */}
      {/* ========================================================================= */}
      {activeVideoUrl && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 rounded-3xl overflow-hidden max-w-4xl w-full border border-slate-800 shadow-2xl space-y-0">
            <div className="px-5 py-3 bg-slate-950 flex items-center justify-between text-white border-b border-slate-800">
              <span className="text-xs font-bold flex items-center gap-2">
                <Play className="w-4 h-4 text-rose-500 fill-rose-500" />
                <span>Daily Video Masterclass — {selectedDate}</span>
              </span>
              <button
                onClick={() => setActiveVideoUrl(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="relative aspect-video w-full bg-black">
              <iframe
                src={(() => {
                  const raw = activeVideoUrl.trim();
                  if (raw.includes('youtube.com/embed/') || raw.includes('youtube-nocookie.com/embed/')) {
                    return raw.includes('autoplay=1') ? raw : `${raw}${raw.includes('?') ? '&' : '?'}autoplay=1&rel=0`;
                  }
                  const match = raw.match(/^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
                  if (match && match[2] && match[2].length === 11) {
                    return `https://www.youtube-nocookie.com/embed/${match[2]}?autoplay=1&rel=0`;
                  }
                  return raw;
                })()}
                title="Current Affairs Video Masterclass"
                className="w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 9. IN-SITE PDF VIEWER MODAL */}
      {/* ========================================================================= */}
      <PDFViewerModal
        paper={previewPdfUrl ? {
          id: 'ca-pdf',
          exam_id: 'ca',
          title: currentDayData?.title ? `${currentDayData.title} PDF` : `Daily Current Affairs PDF — ${selectedDate}`,
          slug: `daily-ca-${selectedDate}`,
          year: new Date(selectedDate).getFullYear() || 2026,
          pdf_url: previewPdfUrl,
          has_answer_key: true,
          download_count: typeof currentDayData?.downloads_count === 'number' ? currentDayData.downloads_count : 0,
          source: currentDayData?.source || 'PIB / The Hindu / Govt. Gazette',
          language: currentDayData?.language || 'English & Hindi',
          file_size_bytes: currentDayData?.file_size_bytes || 3355443,
          created_at: selectedDate,
          is_verified: true,
          subject: 'Current Affairs & GK'
        } : null}
        isOpen={!!previewPdfUrl}
        onClose={() => setPreviewPdfUrl(null)}
      />

    </div>
  );
}

export default function CurrentAffairsFeedPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-20 text-center text-slate-400 text-sm">Loading Daily Current Affairs Hub...</div>}>
      <CurrentAffairsHubContent />
    </Suspense>
  );
}
