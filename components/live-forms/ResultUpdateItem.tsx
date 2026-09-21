'use client';

import React from 'react';
import { 
  CheckCircle2, 
  Clock, 
  Circle, 
  ExternalLink, 
  Download, 
  AlertCircle 
} from 'lucide-react';
import { LiveFormUpdateItem, LiveFormUpdateStatus } from '@/lib/types';
import { getSafeUrl } from '@/lib/live-forms/liveFormSchema';

interface ResultUpdateItemProps {
  item: LiveFormUpdateItem;
}

export const ResultUpdateItem: React.FC<ResultUpdateItemProps> = ({ item }) => {
  const safeLinkUrl = getSafeUrl(item.link_url);
  const safeDownloadUrl = getSafeUrl(item.download_url);
  const getStatusConfig = (status: LiveFormUpdateStatus) => {
    switch (status) {
      case 'Released':
        return {
          badgeBg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          dotBg: 'bg-emerald-500',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
          label: 'Released',
        };
      case 'Upcoming':
        return {
          badgeBg: 'bg-brand-50 text-brand-700 border-brand-200',
          dotBg: 'bg-brand-500',
          icon: <Clock className="w-3.5 h-3.5 text-brand-600" />,
          label: 'Upcoming',
        };
      case 'Closed':
        return {
          badgeBg: 'bg-rose-50 text-rose-800 border-rose-200',
          dotBg: 'bg-rose-500',
          icon: <AlertCircle className="w-3.5 h-3.5 text-rose-600" />,
          label: 'Closed',
        };
      case 'Not Released':
      default:
        return {
          badgeBg: 'bg-slate-100/80 text-slate-500 border-slate-200',
          dotBg: 'bg-slate-400',
          icon: <Circle className="w-3 h-3 text-slate-400" />,
          label: 'Not Released Yet',
        };
    }
  };

  const config = getStatusConfig(item.status);

  return (
    <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50/70 hover:bg-slate-50 border border-slate-200/90 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group min-w-0 overflow-hidden">
      
      {/* Stage Name & Date / Notes */}
      <div className="space-y-1 min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0">
          <span className="text-sm font-bold text-slate-900 group-hover:text-brand-900 transition-colors break-words">
            {item.stage}
          </span>
          {item.notes && (
            <span className="hidden md:inline text-[11px] text-slate-400">• {item.notes}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 min-w-0">
          {item.date_text ? (
            <span className="font-semibold text-slate-700 break-words">{item.date_text}</span>
          ) : (
            <span className="text-slate-400 italic">Timeline to be announced</span>
          )}
        </div>
      </div>

      {/* Status Badge & Action Links */}
      <div className="flex flex-wrap items-center gap-2 shrink-0 self-stretch sm:self-center justify-between sm:justify-end pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200/60 min-w-0">
        <span
          className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs font-extrabold border shrink-0 ${config.badgeBg}`}
        >
          {config.icon}
          <span>{config.label}</span>
        </span>

        {item.status !== 'Not Released' && safeLinkUrl && (
          <a
            href={safeLinkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-800 font-bold text-xs flex items-center space-x-1.5 transition-all shadow-2xs shrink-0"
          >
            <span>{item.action_label || 'View'}</span>
            <ExternalLink className="w-3 h-3 text-slate-400 shrink-0" />
          </a>
        )}

        {item.status !== 'Not Released' && safeDownloadUrl && (
          <a
            href={safeDownloadUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[36px] px-3 sm:px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-bold text-xs flex items-center space-x-1.5 transition-all shadow-sm shrink-0"
          >
            <Download className="w-3 h-3 shrink-0" />
            <span>Download</span>
          </a>
        )}
      </div>

    </div>
  );
};

export default ResultUpdateItem;
