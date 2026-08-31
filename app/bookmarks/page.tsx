'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Bookmark, 
  Trash2, 
  ArrowRight, 
  FileText, 
  Clock, 
  Sparkles, 
  BookOpen, 
  Zap,
  CheckCircle2,
  ChevronRight,
  Eye,
  Award,
  Layers,
  RotateCcw
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { useAuth } from '@/lib/context/AuthContext';
import { MathRenderer } from '@/components/ui/MathRenderer';
import { PDFViewerModal } from '@/components/ui/PDFViewerModal';
import { PYQPaper } from '@/lib/types';

export default function BookmarksHubPage() {
  const { profile, user, loading: authLoading } = useAuth();
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'question' | 'pyq_paper' | 'current_affairs' | 'live_form' | 'study_material'>('question');
  const [loading, setLoading] = useState<boolean>(true);

  // PDF Preview Modal for saved PYQ Papers
  const [previewPaper, setPreviewPaper] = useState<PYQPaper | null>(null);
  const [isViewerOpen, setIsViewerOpen] = useState<boolean>(false);

  useEffect(() => {
    if (authLoading) return;
    if (!profile?.id && !user?.id) {
      setLoading(false);
      return;
    }

    const fetchBookmarks = async () => {
      try {
        const { data } = await supabase
          .from('bookmarks')
          .select('*')
          .eq('user_id', profile?.id || user?.id)
          .order('created_at', { ascending: false });

        if (data) setBookmarks(data);
      } catch (err) {
        console.error('Error loading bookmarks:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchBookmarks();
  }, [profile?.id, user?.id, authLoading]);

  const removeBookmark = async (id: string, contentType: string) => {
    if (!profile?.id) return;
    await supabase.from('bookmarks').delete().eq('id', id).eq('user_id', profile.id).eq('content_type', contentType);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const filteredBookmarks = bookmarks.filter((b) => b.content_type === activeTab);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      
      {/* 1. HEADER SECTION */}
      <section className="bg-white border-b border-slate-200/90 pt-8 pb-10 sm:pt-10 sm:pb-12 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          
          <nav aria-label="Breadcrumb" className="flex items-center space-x-2 text-xs text-slate-500">
            <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <Link href="/pyqs" className="hover:text-slate-900 transition-colors">Practice</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-brand-600 font-semibold">Saved Library</span>
          </nav>

          <div className="space-y-2">
            <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold uppercase tracking-wider">
              <Bookmark className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
              <span>Personal Study Bookmarks</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight">
              Saved Questions & Resources
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Access your bookmarked PYQ shift papers, difficult questions, live government form deadlines, and revision capsules.
            </p>
          </div>

        </div>
      </section>

      {/* 2. MAIN BOOKMARKS LIST */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        
        {/* Navigation Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pb-1 scrollbar-none border-b border-slate-200">
          {([
            { id: 'question', label: 'Questions', icon: FileText },
            { id: 'live_form', label: 'Live Forms', icon: Zap },
            { id: 'pyq_paper', label: 'PYQ Papers', icon: BookOpen },
            { id: 'current_affairs', label: 'Current Affairs', icon: Sparkles },
            { id: 'study_material', label: 'Study Material', icon: Layers },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const count = bookmarks.filter((b) => b.content_type === tab.id).length;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap border-b-2 ${
                  isActive
                    ? 'border-brand-600 text-brand-700 bg-white shadow-2xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  isActive ? 'bg-brand-50 text-brand-700' : 'bg-slate-100 text-slate-500'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Content Area */}
        {loading ? (
          <div className="py-20 text-center text-slate-400 space-y-3">
            <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs font-bold">Loading your saved study library...</p>
          </div>
        ) : (!profile?.id && !user?.id) ? (
          <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-4 max-w-lg mx-auto shadow-sm">
            <Bookmark className="w-12 h-12 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-800">Sign in to Access Your Library</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Sign in to save and access your difficult questions, PYQ shift solutions, and live form deadlines from anywhere.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Link
                href="/auth/login?redirect=/bookmarks"
                className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-md shadow-brand-600/20 transition-all flex items-center space-x-1.5"
              >
                <span>Sign In to Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/auth/signup?redirect=/bookmarks"
                className="px-6 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-all"
              >
                <span>Register</span>
              </Link>
            </div>
          </div>
        ) : filteredBookmarks.length > 0 ? (
          <div className="space-y-4">
            {filteredBookmarks.map((item) => (
              <div
                key={item.id}
                className="p-5 sm:p-6 rounded-2xl bg-white border border-slate-200/90 shadow-2xs hover:border-brand-300 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold uppercase text-brand-700 bg-brand-50 border border-brand-200 px-2 py-0.5 rounded">
                      {item.content_type.replace('_', ' ')}
                    </span>
                    {item.metadata?.subject && (
                      <span className="text-xs text-slate-500 font-medium">
                        {item.metadata.subject}
                      </span>
                    )}
                    {item.metadata?.organization && (
                      <span className="text-xs text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded">
                        {item.metadata.organization}
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-bold text-slate-900 line-clamp-2">
                    <MathRenderer text={item.metadata?.title || item.metadata?.question_text || 'Saved Practice Item'} />
                  </h4>
                </div>

                <div className="flex items-center space-x-2.5 shrink-0 self-end sm:self-auto">
                  {item.content_type === 'question' ? (
                    <Link
                      href={`/pyqs/practice?qid=${item.content_id}`}
                      className="px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-colors"
                    >
                      <span>Practice Question</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : item.content_type === 'live_form' ? (
                    <Link
                      href={`/live-forms/${item.metadata?.slug || item.content_id}`}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-colors"
                    >
                      <span>View Form Details</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : item.content_type === 'current_affairs' ? (
                    <Link
                      href={item.metadata?.slug ? `/current-affairs/${item.metadata.slug}` : `/current-affairs`}
                      className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-colors"
                    >
                      <span>Read Analysis</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : item.content_type === 'study_material' ? (
                    <Link
                      href="/study-material"
                      className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-black text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-colors"
                    >
                      <span>Open Materials</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <Link
                      href="/pyqs"
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center space-x-1.5 transition-colors"
                    >
                      <span>Open Library</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}

                  <button
                    onClick={() => removeBookmark(item.id, item.content_type)}
                    className="p-2 rounded-xl border border-slate-200 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    title="Remove Bookmark"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-4">
            <Bookmark className="w-12 h-12 text-slate-300 mx-auto" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-800">No saved items in this category</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Bookmark questions during mock tests and PYQ drills to quickly review them before your exam.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <Link
                href="/pyqs"
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs shadow-sm transition-colors"
              >
                Explore PYQs Library
              </Link>
              <Link
                href="/pyqs/practice"
                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
              >
                Start Topic Drill
              </Link>
            </div>
          </div>
        )}

      </main>

      {/* PDF VIEWER MODAL */}
      <PDFViewerModal
        paper={previewPaper}
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
      />

    </div>
  );
}
