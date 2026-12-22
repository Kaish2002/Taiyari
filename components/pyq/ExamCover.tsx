import React from 'react';
import { FileText, Landmark, Stethoscope, Building2 } from 'lucide-react';
import type { ExamThemeKey } from '@/lib/pyq/examTheme';

export const EXAM_ICONS: Record<ExamThemeKey, React.ComponentType<{ className?: string }>> = {
  ssc: Building2,
  upsc: Landmark,
  neet: Stethoscope,
  other: FileText,
};

/** Background drawing for an exam's cover: answer bubbles (SSC), arcs (UPSC), a heartbeat (NEET). */
export function ExamMotif({ theme, className = '' }: { theme: ExamThemeKey; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 112"
      preserveAspectRatio="xMaxYMid slice"
      // A fixed width on the right, faded on the left, so wide banners don't blow the drawing up
      className={`pointer-events-none absolute inset-y-0 right-0 h-full w-80 max-w-full text-white [mask-image:linear-gradient(to_right,transparent,black_45%)] ${className}`}
      fill="none"
      stroke="currentColor"
    >
      {theme === 'ssc' && (
        <g opacity="0.16" strokeWidth="2">
          {[0, 1, 2, 3].map((row) =>
            [0, 1, 2, 3].map((col) => (
              <circle
                key={`${row}-${col}`}
                cx={196 + col * 24}
                cy={20 + row * 24}
                r="7"
                fill={col === [1, 3, 0, 2][row] ? 'currentColor' : 'none'}
              />
            ))
          )}
        </g>
      )}
      {theme === 'upsc' && (
        <g opacity="0.14" strokeWidth="2">
          {[28, 46, 64, 82, 100].map((r) => (
            <circle key={r} cx="268" cy="112" r={r} />
          ))}
        </g>
      )}
      {theme === 'neet' && (
        <g opacity="0.25" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M0 60H150l10-2 10-14 12 30 14-44 14 40 10-10h16l8-6 10 6h66" />
        </g>
      )}
    </svg>
  );
}
