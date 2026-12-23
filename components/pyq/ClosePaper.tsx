'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';

/** The entries of this tab's history that belong to our site. Older browsers do not have it. */
interface SiteHistory {
  entries(): Array<{ url: string | null }>;
  currentEntry: { index: number } | null;
}

/** Whether the page before this one is a list of papers, so that going back closes the paper. */
function cameFromList(): boolean {
  const history = (window as { navigation?: SiteHistory }).navigation;
  const before = history?.entries()[(history.currentEntry?.index ?? 0) - 1]?.url;
  if (!before) return false;
  const { pathname } = new URL(before);
  return pathname === '/pyqs' || /^\/exams\/[^/]+(\/pyq)?$/.test(pathname);
}

/** Closes a paper: back to the list the student left, at the same place, or else to all papers. */
export function ClosePaper({ className, children }: { className: string; children?: React.ReactNode }) {
  const router = useRouter();
  return (
    <Link
      href="/pyqs"
      aria-label="Close this paper"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !cameFromList()) return;
        e.preventDefault();
        router.back();
      }}
      className={className}
    >
      <X className="h-5 w-5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
      {children}
    </Link>
  );
}
