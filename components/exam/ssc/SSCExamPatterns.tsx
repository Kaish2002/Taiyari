'use client';

import React, { useEffect, useRef } from 'react';
import { SSCCGLSection } from './SSCCGLSection';
import { SSCCHSLSection } from './SSCCHSLSection';
import { SSCMTSSection } from './SSCMTSSection';
import { SSCGDSection } from './SSCGDSection';
import { SSCCPOSection } from './SSCCPOSection';
import { SSCSpecializedExams, type SpecializedTab } from './SSCSpecializedExams';

export const SSC_PATTERN_TABS = [
  { id: 'cgl', label: 'CGL', hint: 'Graduate' },
  { id: 'chsl', label: 'CHSL', hint: '12th' },
  { id: 'mts', label: 'MTS', hint: '10th' },
  { id: 'gd', label: 'GD', hint: '10th' },
  { id: 'cpo', label: 'CPO', hint: 'Graduate' },
  { id: 'je', label: 'JE', hint: 'Engineering' },
  { id: 'steno', label: 'Steno', hint: '12th' },
  { id: 'jht', label: 'JHT', hint: 'PG' },
  { id: 'selection_posts', label: 'Selection Posts', hint: 'All levels' },
] as const;

export type SSCPatternTab = (typeof SSC_PATTERN_TABS)[number]['id'];

export const isPatternTab = (value: string): value is SSCPatternTab =>
  SSC_PATTERN_TABS.some((t) => t.id === value);

const SPECIALIZED: readonly SpecializedTab[] = ['je', 'steno', 'jht', 'selection_posts'];

interface SSCExamPatternsProps {
  activeTab: SSCPatternTab;
  onChange: (tab: SSCPatternTab) => void;
}

export const SSCExamPatterns: React.FC<SSCExamPatternsProps> = ({ activeTab, onChange }) => {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Keep the selected chip visible in the horizontally scrolling tab bar on phones.
  useEffect(() => {
    // Scroll only the tab bar horizontally; scrollIntoView would also move the page.
    const tab = tabRefs.current[activeTab];
    const bar = tab?.parentElement;
    if (tab && bar && bar.scrollWidth > bar.clientWidth) {
      bar.scrollTo({ left: tab.offsetLeft - bar.clientWidth / 2 + tab.clientWidth / 2, behavior: 'smooth' });
    }
  }, [activeTab]);

  const renderPanel = () => {
    switch (activeTab) {
      case 'cgl':
        return <SSCCGLSection />;
      case 'chsl':
        return <SSCCHSLSection />;
      case 'mts':
        return <SSCMTSSection />;
      case 'gd':
        return <SSCGDSection />;
      case 'cpo':
        return <SSCCPOSection />;
      default:
        return SPECIALIZED.includes(activeTab as SpecializedTab) ? (
          <SSCSpecializedExams activeTab={activeTab as SpecializedTab} />
        ) : null;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-1">
        <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">
          Exam pattern
        </h2>
        <p className="text-sm text-slate-600">Pick an exam to see its stages, sections, marks and negative marking.</p>
      </div>

      <div
        role="tablist"
        aria-label="SSC exam"
        className="relative -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 scrollbar-none sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {SSC_PATTERN_TABS.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls="ssc-pattern-panel"
              onClick={() => onChange(tab.id)}
              className={`shrink-0 rounded-xl px-3.5 py-2 text-left transition ${
                selected
                  ? 'bg-slate-900 text-white shadow-md shadow-slate-900/10'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:ring-slate-300'
              }`}
            >
              <span className="block text-sm font-bold leading-tight">{tab.label}</span>
              <span className={`block text-[10px] font-medium ${selected ? 'text-slate-300' : 'text-slate-500'}`}>
                {tab.hint}
              </span>
            </button>
          );
        })}
      </div>

      <div id="ssc-pattern-panel" role="tabpanel">
        {renderPanel()}
      </div>
    </div>
  );
};

export default SSCExamPatterns;
