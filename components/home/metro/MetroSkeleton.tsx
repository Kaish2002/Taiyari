import type { ReactNode } from 'react';

export const PAGE = 'min-h-screen bg-brand-100 pb-10 text-slate-900 max-lg:-mb-16 lg:pb-14';
export const WIDE = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8';

/** The dark blue part of the page, with the map. */
export function Night({ children }: { children: ReactNode }) {
  return <section className="bg-[#17153d] text-white"><div className={`${WIDE} pb-[76px] pt-4 lg:pb-[92px] lg:pt-8`}>{children}</div></section>;
}

/** Where the next stop will stand. */
export const HeadingBars = () => (
  <div role="status" className="mt-5 flex animate-pulse items-center justify-between gap-4 lg:justify-start">
    <span className="sr-only">Loading your map</span>
    <div className="h-[72px] w-48 rounded-xl bg-white/10 lg:h-24 lg:w-96" />
    <div className="h-[52px] w-28 rounded-[14px] bg-white/10" />
  </div>
);

export const MapBars = () => <div className="mt-5 h-[142px] animate-pulse rounded-[18px] bg-white/[0.07] lg:mt-9 lg:h-[190px]" />;

/** Shown while we find out who is there. */
export function MetroSkeleton() {
  return (
    <div className={PAGE}>
      <Night>
        <div className="h-11 w-56 animate-pulse rounded-full bg-white/10" />
        <HeadingBars />
        <MapBars />
      </Night>
    </div>
  );
}
