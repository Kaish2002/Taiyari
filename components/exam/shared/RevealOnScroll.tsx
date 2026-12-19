'use client';

import { useRevealOnScroll } from '@/components/home/guest/useRevealOnScroll';

/** Drop-in client island that fades [data-reveal] elements in as they scroll into view. */
export function RevealOnScroll() {
  useRevealOnScroll();
  return null;
}

export default RevealOnScroll;
