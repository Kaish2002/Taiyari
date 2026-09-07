'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { CurrentAffairsItem } from '@/lib/types';
import { formatIndianDate } from '@/lib/utils/deadlineHelper';

interface MobileCurrentAffairsCardProps {
  item: CurrentAffairsItem;
}

export const MobileCurrentAffairsCard: React.FC<MobileCurrentAffairsCardProps> = ({ item }) => {
  return (
    <div className="clay-card h-full p-4 rounded-2xl bg-white border border-sky-100/90 hover:border-sky-300 shadow-xs flex flex-col justify-between space-y-3">
      <div className="space-y-2">
        {/* Top: Category + Date */}
        <div className="flex items-center justify-between text-[11px] text-slate-400">
          <span className="font-bold text-sky-800 bg-sky-50 border border-sky-200/70 px-2 py-0.5 rounded-md truncate max-w-[60%]">
            {item.category || 'National Affairs'}
          </span>
          <span className="text-[10px] font-medium text-slate-500 shrink-0">
            {formatIndianDate(item.published_date)}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug pt-0.5">
          {item.title}
        </h3>

        {/* Summary Snippet */}
        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed font-normal">
          {item.summary || item.content}
        </p>
      </div>

      {/* Action */}
      <Link
        href={`/current-affairs/${item.slug}`}
        className="w-full min-h-[44px] rounded-xl bg-sky-50 hover:bg-sky-600 active:bg-sky-700 hover:text-white text-sky-700 font-bold text-xs text-center transition-all flex items-center justify-center space-x-1 group"
      >
        <span>Read Full Analysis</span>
        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
      </Link>
    </div>
  );
};

export default MobileCurrentAffairsCard;
