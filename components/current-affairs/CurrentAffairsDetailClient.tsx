'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Sparkles, 
  Calendar, 
  ArrowLeft, 
  Zap, 
  CheckCircle2, 
  Play, 
  ShieldCheck 
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { CurrentAffairsItem } from '@/lib/types';
import { formatDate } from '@/lib/utils/formatters';

export function CurrentAffairsDetailClient({ slug, initialItem }: { slug: string; initialItem?: CurrentAffairsItem | null }) {
  const [item, setItem] = useState<CurrentAffairsItem | null>(initialItem || null);
  const [loading, setLoading] = useState(!initialItem);

  useEffect(() => {
    if (initialItem) {
      setItem(initialItem);
      setLoading(false);
      return;
    }
    const fetchArticle = async () => {
      if (!slug) return;
      try {
        const { data } = await supabase
          .from('current_affairs')
          .select('*')
          .eq('slug', slug)
          .single();

        if (data) setItem(data);
      } finally {
        setLoading(false);
      }
    };
    fetchArticle();
  }, [slug, initialItem]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-slate-400 text-sm font-semibold">Loading editorial analysis...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-900">Article not found</h2>
        <p className="text-xs text-slate-500">The requested current affairs update could not be located.</p>
        <Link href="/current-affairs" className="inline-block px-5 py-2.5 rounded-xl bg-purple-600 text-white text-xs font-bold">
          Back to Current Affairs
        </Link>
      </div>
    );
  }

  const getEmbedUrl = (url?: string | null) => {
    if (!url) return null;
    if (url.includes('embed/')) return url;
    const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    return match ? `https://www.youtube-nocookie.com/embed/${match[1]}` : null;
  };

  const embedUrl = getEmbedUrl(item.youtube_url);
  const importantFacts: string[] = item.important_facts || [];
  const keyTakeaways: string[] = item.key_takeaways || [];
  const tags: string[] = item.tags || [];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      
      {/* Back Link */}
      <div className="flex items-center justify-between">
        <Link
          href="/current-affairs"
          className="inline-flex items-center space-x-2 text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Current Affairs Feed</span>
        </Link>

        <Link
          href={`/current-affairs/quiz?date=${item.published_date}`}
          className="px-3.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs flex items-center space-x-1.5"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Take 10-Q Daily Quiz</span>
        </Link>
      </div>

      {/* Main Article Container */}
      <article className="p-6 sm:p-10 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-8">
        
        {/* Header Metadata */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase text-purple-700 bg-purple-50 px-3 py-1 rounded-full border border-purple-200">
              {item.category}
            </span>
            <div className="flex items-center space-x-1.5 text-xs text-slate-400 font-medium">
              <Calendar className="w-3.5 h-3.5" />
              <span>Published on {formatDate(item.published_date)}</span>
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 leading-tight">
            {item.title}
          </h1>

          {/* Executive Summary */}
          {item.summary && (
            <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100 text-xs sm:text-sm text-purple-950 font-medium leading-relaxed">
              <strong>Executive Summary:</strong> {item.summary}
            </div>
          )}
        </div>

        {/* Embedded YouTube Video Masterclass */}
        {embedUrl && (
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Play className="w-4 h-4 text-rose-600 fill-rose-600" />
              <span>Curated Video Masterclass & Analysis</span>
            </div>
            <div className="aspect-video w-full rounded-2xl overflow-hidden shadow-md border border-slate-200 bg-black">
              <iframe
                src={embedUrl}
                title={item.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full"
              />
            </div>
          </div>
        )}

        {/* Detailed Explanation / Body */}
        <div className="prose prose-slate max-w-none text-sm sm:text-base text-slate-700 leading-relaxed space-y-4 font-normal whitespace-pre-line border-t border-slate-100 pt-6">
          {item.content}
        </div>

        {/* Important Facts Box */}
        {importantFacts.length > 0 && (
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-brand-600" />
              <span>Important Exam Facts & Static Linkages</span>
            </h3>
            <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
              {importantFacts.map((fact, idx) => (
                <li key={idx} className="flex items-start space-x-2">
                  <span className="text-brand-600 font-black">•</span>
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Key Takeaways Card */}
        {keyTakeaways.length > 0 && (
          <div className="p-6 rounded-2xl bg-purple-50/50 border border-purple-200 space-y-3">
            <h3 className="text-sm font-black text-purple-950 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>Key Takeaways for Revision</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {keyTakeaways.map((takeaway, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white border border-purple-100 text-xs font-semibold text-purple-900 flex items-start space-x-2 shadow-2xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{takeaway}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Exam Relevance Callout */}
        {item.exam_relevance && (
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1 text-xs">
            <span className="font-bold uppercase text-[10px] text-amber-700 tracking-wider">Exam Relevance Target</span>
            <p className="font-semibold">{item.exam_relevance}</p>
          </div>
        )}

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            {tags.map((tag, idx) => (
              <span key={idx} className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1 rounded-xl">
                #{tag}
              </span>
            ))}
          </div>
        )}

      </article>

      {/* CTA Box */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-purple-900 to-indigo-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <h3 className="text-lg font-black">Test your comprehension!</h3>
          <p className="text-xs text-purple-200">Attempt today&apos;s 10-Question rapid current affairs quiz now.</p>
        </div>
        <Link
          href={`/current-affairs/quiz?date=${item.published_date}`}
          className="px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs sm:text-sm shadow-md transition-colors shrink-0 text-center"
        >
          Start 10-Q Quiz
        </Link>
      </div>

    </div>
  );
}

export default CurrentAffairsDetailClient;
