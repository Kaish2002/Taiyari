'use client';

import React from 'react';
import Link from 'next/link';
import { LucideIcon, Clock, ArrowRight } from 'lucide-react';

interface SectionComingSoonProps {
  title?: string;
  message: string;
  subMessage?: string;
  icon?: LucideIcon;
  actionHref?: string;
  actionLabel?: string;
  className?: string;
}

export const SectionComingSoon: React.FC<SectionComingSoonProps> = ({
  title = 'Content will be available soon',
  message,
  subMessage = "We're preparing resources for this exam.",
  icon: Icon = Clock,
  actionHref,
  actionLabel,
  className = '',
}) => {
  return (
    <div
      className={`clay-card p-8 sm:p-10 rounded-2xl bg-white border border-slate-200/90 text-center space-y-4 shadow-xs ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-brand-50 border border-brand-100 text-brand-600 flex items-center justify-center mx-auto shadow-2xs">
        <Icon className="w-6 h-6 text-brand-600" />
      </div>

      <div className="space-y-1.5 max-w-lg mx-auto">
        <h3 className="text-base sm:text-lg font-bold text-slate-900">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">
          {message}
        </p>
        {subMessage && (
          <p className="text-xs text-slate-400 font-medium">
            {subMessage}
          </p>
        )}
      </div>

      {actionHref && actionLabel && (
        <div className="pt-2">
          <Link
            href={actionHref}
            className="inline-flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition-colors"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
          </Link>
        </div>
      )}
    </div>
  );
};
