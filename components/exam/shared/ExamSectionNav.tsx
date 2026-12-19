'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { ExamTheme } from './examThemes';

export interface ExamNavItem {
  id: string;
  label: string;
}

interface ExamSectionNavProps {
  items: ExamNavItem[];
  onJump: (id: string) => void;
  theme: ExamTheme;
}

/** Sticky in-page navigation with scroll-spy. Scrolls horizontally on phones. */
export const ExamSectionNav: React.FC<ExamSectionNavProps> = ({ items, onJump, theme }) => {
  const [active, setActive] = useState(items[0]?.id ?? '');
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const els = items
      .map((item) => document.getElementById(item.id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: '-140px 0px -55% 0px', threshold: 0 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  useEffect(() => {
    const chip = chipRefs.current[active];
    const scroller = chip?.parentElement;
    if (chip && scroller && scroller.scrollWidth > scroller.clientWidth) {
      scroller.scrollTo({ left: chip.offsetLeft - scroller.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
    }
  }, [active]);

  return (
    <nav
      aria-label="On this page"
      className="sticky top-14 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md sm:top-16 lg:top-20"
    >
      <div className="relative mx-auto flex max-w-7xl gap-1.5 overflow-x-auto px-4 py-2.5 scrollbar-none sm:px-6 lg:px-8">
        {items.map((item) => {
          const selected = item.id === active;
          return (
            <button
              key={item.id}
              ref={(el) => {
                chipRefs.current[item.id] = el;
              }}
              type="button"
              onClick={() => {
                setActive(item.id);
                onJump(item.id);
              }}
              aria-current={selected ? 'true' : undefined}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                selected ? theme.navActive : theme.navIdle
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default ExamSectionNav;
