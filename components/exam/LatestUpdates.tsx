'use client';

import React, { useState } from 'react';
import { 
  Bell, 
  Calendar, 
  ExternalLink, 
  AlertCircle, 
  ArrowRight, 
  FileText, 
  CheckCircle2, 
  Sparkles,
  ChevronRight,
  X
} from 'lucide-react';
import { ExamUpdate } from '@/lib/types';
import { formatDate } from '@/lib/utils/formatters';

interface LatestUpdatesProps {
  examSlug: string;
  examName: string;
  updates: ExamUpdate[];
  loading?: boolean;
}

export const LatestUpdates: React.FC<LatestUpdatesProps> = ({
  examSlug,
  examName,
  updates,
  loading = false,
}) => {
  const [selectedUpdate, setSelectedUpdate] = useState<ExamUpdate | null>(null);

  const getCategoryBadge = (cat: string) => {
    switch (cat) {
      case 'Notification':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Application':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Exam':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Admit Card':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Result':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Counselling':
        return 'bg-teal-50 text-teal-700 border-teal-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <section id="latest-updates-section" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-extrabold uppercase tracking-wider text-rose-600 flex items-center gap-1.5">
            <Bell className="w-3.5 h-3.5" />
            <span>Official Announcements</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Latest {examName} Updates
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Real-time notifications, application circulars, admit card releases, and counselling bulletins.
          </p>
        </div>

        {updates.length > 0 && (
          <span className="text-xs font-bold text-slate-500 self-start sm:self-auto">
            {updates.length === 1 ? '1 Official Notice' : `${updates.length} Official Notices`}
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 animate-pulse h-48" />
          ))}
        </div>
      ) : updates.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {updates.map((up) => {
            const badgeStyle = getCategoryBadge(up.category);

            return (
              <div
                key={up.id}
                className="clay-card p-6 rounded-3xl bg-white border border-slate-200/90 hover:border-brand-300 hover:shadow-lg transition-all duration-200 flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  {/* Category & Important Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${badgeStyle}`}>
                      {up.category}
                    </span>

                    <div className="flex items-center space-x-2">
                      {up.is_important && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-rose-50 text-rose-600 border border-rose-200">
                          Important
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-slate-400">
                        {formatDate(up.published_date)}
                      </span>
                    </div>
                  </div>

                  {/* Title */}
                  <h3 className="text-base font-black text-slate-900 group-hover:text-brand-600 transition-colors line-clamp-2">
                    {up.title}
                  </h3>

                  {/* Description */}
                  <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                    {up.summary || up.content || 'Click below to read the complete notification summary and download the official circular.'}
                  </p>
                </div>

                {/* Bottom Read More Action */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setSelectedUpdate(up)}
                    className="text-xs font-bold text-brand-600 hover:text-brand-700 flex items-center space-x-1"
                  >
                    <span>Read Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  {up.link_url && (
                    <a
                      href={up.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center space-x-1"
                    >
                      <span>Official Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 space-y-3 max-w-md mx-auto p-6">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Bell className="w-6 h-6" />
          </div>
          <h4 className="text-base font-bold text-slate-800">
            No {examName} updates available yet.
          </h4>
          <p className="text-xs text-slate-400 leading-relaxed">
            We continuously track verified announcements from official conducting bodies. Updates will appear here as soon as they are released.
          </p>
        </div>
      )}

      {/* Read More Modal */}
      {selectedUpdate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150 border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center space-x-2">
                <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase border ${getCategoryBadge(selectedUpdate.category)}`}>
                  {selectedUpdate.category}
                </span>
                <span className="text-xs font-bold text-slate-400">
                  {formatDate(selectedUpdate.published_date)}
                </span>
              </div>
              <button 
                onClick={() => setSelectedUpdate(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <h3 className="text-lg font-black text-slate-900 leading-snug">
                {selectedUpdate.title}
              </h3>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {selectedUpdate.content || selectedUpdate.summary}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between">
              <button
                onClick={() => setSelectedUpdate(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Close
              </button>

              {selectedUpdate.link_url && (
                <a
                  href={selectedUpdate.link_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-bold text-xs shadow-md shadow-brand-500/20 inline-flex items-center space-x-1.5"
                >
                  <span>Visit Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}

    </section>
  );
};

export default LatestUpdates;
