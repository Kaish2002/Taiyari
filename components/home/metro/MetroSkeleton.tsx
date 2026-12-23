import type { ReactNode } from 'react';

export const PAGE = 'min-h-screen bg-brand-100 pb-10 text-slate-900 max-lg:-mb-16 lg:pb-14';
export const WIDE = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';

/** The dark blue part of the page, with the map. */
export function Night({ children }: { children: ReactNode }) {
  return <section className="bg-[#17153d] text-white"><div className={`${WIDE} pb-14 pt-4 sm:pb-16 lg:pt-10`}>{children}</div></section>;
}

/** Where the next stop will stand. */
export const HeadingBars = () => (
  <div role="status" className="mt-3 animate-pulse space-y-4 lg:mt-4">
    <span className="sr-only">Loading your map</span>
    <div className="h-20 max-w-xl rounded-xl bg-white/10 lg:h-14" />
    <div className="h-5 w-4/5 max-w-md rounded-lg bg-white/10" />
    <div className="h-12 w-60 rounded-xl bg-white/10 lg:h-[54px]" />
  </div>
);

export const MapBars = () => <div className="mt-6 h-[320px] animate-pulse rounded-[18px] bg-white/[0.07]" />;

/** Shown while we find out who is there. */
export function MetroSkeleton() {
  return (
    <div className={PAGE}>
      <Night>
        <div className="h-9 w-56 animate-pulse rounded-full bg-white/10" />
        <HeadingBars />
        <MapBars />
      </Night>
    </div>
  );
}
