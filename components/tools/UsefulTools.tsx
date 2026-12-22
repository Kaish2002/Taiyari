import React from 'react';
import Link from 'next/link';
import { ArrowRight, Wrench, Sparkles } from 'lucide-react';
import { ToolItem, DEFAULT_LIVE_FORM_TOOLS } from '@/lib/tools/toolsData';

export interface UsefulToolsProps {
  /**
   * List of tools to display. Defaults to DEFAULT_LIVE_FORM_TOOLS.
   */
  tools?: ToolItem[];
  /**
   * Section title. Defaults to "Useful Tools".
   */
  title?: string;
  /**
   * Section subtitle. Defaults to "Quick tools for eligibility and academic planning".
   */
  subtitle?: string;
  /**
   * Optional additional container class name.
   */
  className?: string;
  /** One short row for each tool, for a sidebar. Two columns there cut the names off. */
  isNarrow?: boolean;
}

export function UsefulTools({
  tools = DEFAULT_LIVE_FORM_TOOLS,
  title = 'Useful Tools',
  subtitle = 'Quick tools for eligibility and academic planning',
  className = '',
  isNarrow = false,
}: UsefulToolsProps) {
  if (!tools || tools.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={title}
      className={`w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 sm:space-y-3.5 min-w-0 overflow-hidden ${className}`}
    >
      {/* Section Header with Accent Tile */}
      <div className="flex items-center justify-between gap-2 min-w-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-brand-50 border border-brand-200/80 text-brand-600 flex items-center justify-center shrink-0 shadow-2xs">
            <Wrench className="w-4 h-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
              <span>{title}</span>
            </h2>
            {subtitle && !isNarrow && (
              <p className="text-[11px] sm:text-xs text-slate-500 leading-tight truncate">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        <span className={`${isNarrow ? 'hidden' : 'hidden sm:inline-flex'} items-center gap-1 px-2.5 py-0.5 rounded-full bg-brand-50/80 text-brand-700 border border-brand-200/60 text-[10px] font-extrabold uppercase shrink-0`}>
          <Sparkles className="w-3 h-3" />
          <span>Calculators</span>
        </span>
      </div>

      {/* Responsive Tools Cards Grid */}
      <div className={`grid grid-cols-1 ${isNarrow ? '' : 'sm:grid-cols-2'} gap-3 sm:gap-3.5 w-full min-w-0 pt-0.5`}>
        {tools.map((tool) => {
          const Icon = tool.icon;
          const theme = tool.theme;

          const cardBg = theme?.cardBg || 'bg-gradient-to-br from-slate-50/90 to-white';
          const cardBorder = theme?.cardBorder || 'border-slate-200/80';
          const cardHover = theme?.cardHover || 'hover:border-brand-400 hover:shadow-md hover:shadow-brand-500/10';
          const iconBg = theme?.iconBg || 'bg-brand-600';
          const iconColor = theme?.iconColor || 'text-white shadow-xs shadow-brand-500/20';
          const titleColor = theme?.titleColor || 'text-slate-900 group-hover:text-brand-600';
          const descColor = theme?.descColor || 'text-slate-600';
          const arrowBg = theme?.arrowBg || 'bg-slate-100';
          const arrowColor = theme?.arrowColor || 'text-slate-600';
          const arrowBorder = theme?.arrowBorder || 'border-slate-200';
          const arrowHoverBg = theme?.arrowHoverBg || 'group-hover:bg-brand-600';
          const arrowHoverText = theme?.arrowHoverText || 'group-hover:text-white';

          return (
            <Link
              key={tool.slug}
              href={tool.href}
              className={`group relative flex flex-col justify-between w-full min-w-0 ${isNarrow ? 'p-3' : 'min-h-[72px] p-3.5 sm:p-4'} rounded-xl sm:rounded-2xl border ${cardBorder} ${cardBg} ${cardHover} transition-all duration-200 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 select-none shadow-2xs`}
            >
              {/* Card Header: Icon, Title & Navigation Arrow */}
              <div className="flex items-center justify-between gap-2.5 w-full min-w-0">
                <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                  <div
                    className={`w-8 h-8 rounded-lg sm:rounded-xl ${iconBg} ${iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform duration-200`}
                    aria-hidden="true"
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className={`text-xs sm:text-sm font-bold ${titleColor} transition-colors block truncate`}>
                      {tool.title}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 shrink-0">
                  {tool.badge && (
                    <span className="text-[9px] sm:text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-white/90 border border-slate-200 text-slate-700 shadow-2xs">
                      {tool.badge}
                    </span>
                  )}
                  <span
                    className={`w-7 h-7 rounded-full ${arrowBg} ${arrowColor} border ${arrowBorder} ${arrowHoverBg} ${arrowHoverText} group-hover:border-transparent group-hover:translate-x-0.5 transition-all duration-200 flex items-center justify-center shadow-2xs shrink-0`}
                    aria-hidden="true"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              {/* Card Description */}
              {!isNarrow && <p className={`text-[11px] sm:text-xs ${descColor} leading-relaxed mt-2 line-clamp-2 break-words`}>
                {tool.description}
              </p>}
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default UsefulTools;
