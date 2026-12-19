'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import type { ExamTheme } from './examThemes';

export interface PracticeOption {
  /** Chip label, e.g. "CGL" (used when a banner covers several exams). */
  label: string;
  href: string;
  /** Short line under the title for this option, e.g. "100 Qs · 60 min · −0.50". */
  detail?: string;
}

export interface PracticeTile {
  name: string;
  href: string;
  icon: React.ElementType;
  hint?: string;
}

interface ExamPracticeBannerProps {
  theme: ExamTheme;
  icon: React.ElementType;
  eyebrow: string;
  title: string;
  body: string;
  /** Primary action label, e.g. "Start a mock test". */
  cta: string;
  /** One option = a plain banner; several = exam chips that switch the link. */
  options?: PracticeOption[];
  /** Subject tiles instead of a single action. */
  tiles?: PracticeTile[];
  /** False while the target page is still being prepared. */
  live: boolean;
}

function SoonBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white/80 ring-1 ring-white/20">
      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-current" />
      Opening soon
    </span>
  );
}

/** Practice call-to-action placed between exam-info sections of a hub. */
export const ExamPracticeBanner: React.FC<ExamPracticeBannerProps> = ({
  theme,
  icon: Icon,
  eyebrow,
  title,
  body,
  cta,
  options = [],
  tiles,
  live,
}) => {
  const [selected, setSelected] = useState(0);
  const current = options[selected] ?? options[0];

  return (
    <section className={`tb-shine relative overflow-hidden rounded-3xl p-5 text-white shadow-xl shadow-slate-900/10 sm:p-7 ${theme.bannerBg}`}>
      <div aria-hidden className={`tb-drift pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full blur-3xl ${theme.bannerGlow}`} />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_left,#000,transparent_70%)]" />

      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <div className="flex gap-4 lg:max-w-xl">
          <span className="tb-float hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 sm:flex">
            <Icon className={`h-7 w-7 ${theme.bannerAccent}`} strokeWidth={1.75} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className={`text-[11px] font-bold uppercase tracking-[0.16em] ${theme.bannerAccent}`}>{eyebrow}</p>
              {!live && <SoonBadge />}
            </div>
            <h2 className="mt-1.5 font-display text-xl font-extrabold tracking-tight text-white sm:text-2xl">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-white/75">{body}</p>
            {current?.detail && !tiles && (
              <p className={`mt-2 text-xs font-semibold ${theme.bannerAccent}`}>{current.detail}</p>
            )}
          </div>
        </div>

        {tiles ? (
          <div className={`grid grid-cols-2 gap-2.5 lg:min-w-[420px] ${tiles.length > 3 ? 'sm:grid-cols-4 lg:grid-cols-2' : 'sm:grid-cols-3'}`}>
            {tiles.map(({ name, href, icon: TileIcon, hint }) => (
              <Link
                key={name}
                href={href}
                className={`group flex flex-col gap-2 rounded-2xl p-3.5 ring-1 transition ${theme.bannerTile}`}
              >
                <span className="flex items-center justify-between">
                  <TileIcon className={`h-5 w-5 ${theme.bannerAccent}`} />
                  <ArrowUpRight className="h-4 w-4 text-white/40 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
                </span>
                <span className="text-sm font-bold leading-tight text-white">{name}</span>
                {hint && <span className="text-[11px] text-white/60">{hint}</span>}
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-3 lg:min-w-[320px] lg:items-end">
            {options.length > 1 && (
              <div role="tablist" aria-label="Choose exam" className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 scrollbar-none lg:justify-end">
                {options.map((opt, i) => (
                  <button
                    key={opt.label}
                    type="button"
                    role="tab"
                    aria-selected={i === selected}
                    onClick={() => setSelected(i)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      i === selected ? theme.bannerChipOn : 'bg-white/10 text-white/80 hover:bg-white/15'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}
            {current && (
              <Link
                href={current.href}
                className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold shadow-lg transition sm:w-auto ${theme.bannerBtn}`}
              >
                {options.length > 1 ? `${cta} · ${current.label}` : cta}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default ExamPracticeBanner;
