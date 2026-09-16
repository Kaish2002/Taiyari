import React from 'react';
import Link from 'next/link';
import { ArrowRight, Wrench } from 'lucide-react';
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
}

export function UsefulTools({
  tools = DEFAULT_LIVE_FORM_TOOLS,
  title = 'Useful Tools',
  subtitle = 'Quick tools for eligibility and academic planning',
  className = '',
}: UsefulToolsProps) {
  if (!tools || tools.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={title}
      className={`w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3 sm:space-y-3.5 min-w-0 overflow-hidden ${className}`}
    >
      {/* Section Header */}
      <div className="flex flex-col space-y-1 min-w-0">
        <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center space-x-2 tracking-tight">
          <Wrench className="w-4 h-4 sm:w-5 sm:h-5 text-brand-600 shrink-0" aria-hidden="true" />
          <span>{title}</span>
        </h2>
        {subtitle && (
          <p className="text-xs text-slate-500 leading-normal break-words">
            {subtitle}
          </p>
        )}
      </div>

      {/* Responsive Tools Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5 w-full min-w-0">
        {tools.map((tool) => {
          const Icon = tool.icon;
          const colorBg = tool.color?.bg || 'bg-brand-50';
          const colorText = tool.color?.text || 'text-brand-600';
          const colorBorder = tool.color?.border || 'border-brand-100';

          return (
            <Link
              key={tool.slug}
              href={tool.href}
              className="group relative flex flex-col justify-between w-full min-w-0 min-h-[58px] p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-slate-50 hover:border-brand-300/80 transition-all duration-150 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 select-none"
            >
              {/* Card Header: Icon, Title & Navigation Arrow */}
              <div className="flex items-center justify-between gap-2.5 w-full min-w-0">
                <div className="flex items-center space-x-2.5 min-w-0 flex-1">
                  <div
                    className={`w-8 h-8 rounded-lg sm:rounded-xl ${colorBg} ${colorText} ${colorBorder} border flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform duration-150`}
                    aria-hidden="true"
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-brand-700 transition-colors block truncate">
                      {tool.title}
                    </span>
                  </div>
                </div>

                <div className="flex items-center space-x-1.5 shrink-0">
                  {tool.badge && (
                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-slate-200/70 text-slate-700">
                      {tool.badge}
                    </span>
                  )}
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-slate-400 group-hover:text-brand-600 group-hover:translate-x-0.5 transition-all duration-150"
                    aria-hidden="true"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>

              {/* Card Description */}
              <p className="text-[11px] sm:text-xs text-slate-500 group-hover:text-slate-600 leading-relaxed mt-2 line-clamp-2 break-words">
                {tool.description}
              </p>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default UsefulTools;
