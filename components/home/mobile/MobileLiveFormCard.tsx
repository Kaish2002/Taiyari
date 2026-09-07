'use client';

import React from 'react';
import Link from 'next/link';
import { ExternalLink, Calendar, Users } from 'lucide-react';
import { LiveForm } from '@/lib/types';
import { calculateFormDeadline, formatIndianDate } from '@/lib/utils/deadlineHelper';

interface MobileLiveFormCardProps {
  form: LiveForm;
}

export const MobileLiveFormCard: React.FC<MobileLiveFormCardProps> = ({ form }) => {
  const deadline = calculateFormDeadline(form.application_start_date, form.application_last_date);

  return (
    <div className="clay-card p-4 rounded-2xl bg-white border border-rose-100/90 hover:border-rose-300 shadow-xs flex flex-col justify-between space-y-3">
      <div className="space-y-2">
        {/* Top Badges: Org + Deadline Countdown */}
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md truncate max-w-[55%]">
            {form.organization}
          </span>
          <span
            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md border shrink-0 ${deadline.badgeStyle.bg} ${deadline.badgeStyle.text} ${deadline.badgeStyle.border}`}
          >
            {deadline.timeRemainingText}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug pt-0.5">
          {form.title}
        </h3>

        {/* Key Metadata Strip */}
        <div className="flex items-center gap-3 text-xs text-slate-500 font-medium">
          {form.vacancies && (
            <span className="flex items-center gap-1 font-semibold text-slate-700">
              <Users className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>{typeof form.vacancies === 'number' ? form.vacancies.toLocaleString() : form.vacancies} Posts</span>
            </span>
          )}
          <span className="flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>Last Date: {formatIndianDate(form.application_last_date)}</span>
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 pt-0.5">
        <Link
          href={`/live-forms/${form.slug}`}
          className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-800 font-bold text-xs text-center transition-colors flex items-center justify-center"
        >
          View Details
        </Link>
        {form.official_application_url && (
          <a
            href={form.official_application_url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-50 hover:bg-rose-100 active:bg-rose-200 text-rose-600 border border-rose-200/60 transition-colors flex items-center justify-center"
            title="Apply on Official Portal"
            aria-label="Apply on Official Portal"
          >
            <ExternalLink className="w-4 h-4" />
          </a>
        )}
      </div>
    </div>
  );
};

export default MobileLiveFormCard;
