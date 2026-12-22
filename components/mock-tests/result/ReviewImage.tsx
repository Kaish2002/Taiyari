import React from 'react';

/** A question, option or solution picture on the result page. */
export function ReviewImage({ src, alt }: { src: string | null | undefined; alt: string }) {
  if (!src) return null;
  // Often a signed storage link, so a plain img
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className="mt-3 max-h-80 max-w-full rounded-xl bg-white object-contain ring-1 ring-slate-200" />;
}
