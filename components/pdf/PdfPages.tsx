'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Maximize2, Minimize2, ZoomIn, ZoomOut } from 'lucide-react';

/**
 * Shows a PDF on the page itself, one drawn page under the other. A frame would be simpler,
 * but Android browsers do not show PDFs in frames.
 */

interface PdfPage {
  getViewport(options: { scale: number }): { width: number; height: number };
  render(options: { canvas: HTMLCanvasElement; viewport: unknown }): { promise: Promise<void>; cancel(): void };
}
interface PdfDocument {
  numPages: number;
  getPage(n: number): Promise<PdfPage>;
}
interface PdfJs {
  GlobalWorkerOptions: { workerSrc: string };
  getDocument(options: Record<string, unknown>): { promise: Promise<PdfDocument>; destroy(): Promise<void>; onProgress?: (p: { loaded: number; total: number }) => void };
}

const LIBRARY = '/pdfjs/pdf.min.mjs';
let library: Promise<PdfJs> | null = null;
const loadLibrary = () => {
  library ??= (import(/* webpackIgnore: true */ LIBRARY) as Promise<PdfJs>).then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs';
    return lib;
  });
  library.catch(() => (library = null));
  return library;
};

const ZOOMS = [1, 1.5, 2, 3];
const round = 'flex h-11 w-11 items-center justify-center rounded-xl hover:bg-slate-700 disabled:opacity-40';

function Page({ pdf, number, width, ratio, root, onSeen }: {
  pdf: PdfDocument; number: number; width: number; ratio: number; root: React.RefObject<HTMLDivElement | null>; onSeen: (n: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [isNear, setIsNear] = useState(false);
  const [height, setHeight] = useState<number | null>(null);

  // Pages far away give their memory back: a phone cannot hold a whole paper of pictures
  useEffect(() => {
    const near = new IntersectionObserver(([e]) => setIsNear(e.isIntersecting), { root: root.current, rootMargin: '150% 0px' });
    const middle = new IntersectionObserver(([e]) => e.isIntersecting && onSeen(number), { root: root.current, rootMargin: '-45% 0px -45% 0px' });
    near.observe(box.current!);
    middle.observe(box.current!);
    return () => {
      near.disconnect();
      middle.disconnect();
    };
  }, [number, onSeen, root]);

  useEffect(() => {
    const el = canvas.current;
    if (!isNear || !el || !width) return;
    let isGone = false;
    let task: ReturnType<PdfPage['render']> | null = null;
    (async () => {
      const page = await pdf.getPage(number);
      if (isGone) return;
      const plain = page.getViewport({ scale: 1 });
      setHeight((width * plain.height) / plain.width);
      // Sharp on phone screens, but never above what iPhones can draw (16 million dots)
      const wanted = (width * Math.min(window.devicePixelRatio || 1, 2)) / plain.width;
      const scale = Math.min(wanted, Math.sqrt(16_000_000 / (plain.width * plain.height)));
      const viewport = page.getViewport({ scale });
      el.width = Math.floor(viewport.width);
      el.height = Math.floor(viewport.height);
      task = page.render({ canvas: el, viewport });
      await task.promise;
    })().catch((err) => {
      if (!isGone && err?.name !== 'RenderingCancelledException') console.error(`PDF page ${number} could not be drawn:`, err);
    });
    return () => {
      isGone = true;
      task?.cancel();
      el.width = 0;
      el.height = 0;
    };
  }, [isNear, number, pdf, width]);

  return (
    <div ref={box} data-page={number} className="mx-auto bg-white shadow" style={{ width, height: height ?? width * ratio }}>
      <canvas ref={canvas} role="img" aria-label={`Page ${number}`} className="block h-full w-full" />
    </div>
  );
}

interface PdfPagesProps {
  loadUrl: () => Promise<string>;
  title: string;
  /** The control that leaves the PDF. It stays in the corner, in full screen too. */
  close?: React.ReactNode;
  /** More controls for the bar. */
  children?: React.ReactNode;
}

export function PdfPages({ loadUrl, title, close, children }: PdfPagesProps) {
  const [pdf, setPdf] = useState<PdfDocument | null>(null);
  const [ratio, setRatio] = useState(1.414);
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(0);
  const [isFull, setIsFull] = useState(false);
  const [fit, setFit] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isGone = false;
    let task: ReturnType<PdfJs['getDocument']> | null = null;
    setPdf(null);
    setError(false);
    setPercent(null);
    setPage(1);
    (async () => {
      const [lib, url] = await Promise.all([loadLibrary(), loadUrl()]);
      if (isGone) return;
      task = lib.getDocument({ url, wasmUrl: '/pdfjs/wasm/', standardFontDataUrl: '/pdfjs/standard_fonts/', isEvalSupported: false });
      task.onProgress = ({ loaded, total }) => !isGone && total && setPercent(Math.min(100, Math.round((loaded / total) * 100)));
      const loaded = await task.promise;
      const first = (await loaded.getPage(1)).getViewport({ scale: 1 });
      if (isGone) return;
      setRatio(first.height / first.width);
      setPdf(loaded);
    })().catch((err) => {
      if (isGone) return;
      console.error('PDF could not be opened:', err);
      setError(true);
    });
    return () => {
      isGone = true;
      task?.destroy().catch(() => undefined);
    };
  }, [loadUrl, attempt]);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const measure = () => setFit(Math.min(900, el.clientWidth - 16));
    const watcher = new ResizeObserver(measure);
    watcher.observe(el);
    measure();
    return () => watcher.disconnect();
  }, []);

  useEffect(() => {
    if (!isFull) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setIsFull(false);
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', close);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener('keydown', close);
    };
  }, [isFull]);

  const onSeen = useCallback((n: number) => setPage(n), []);

  return (
    <section aria-label={title} className={isFull ? 'fixed inset-0 z-[60] flex flex-col bg-slate-300' : 'flex h-[80dvh] flex-col overflow-hidden rounded-2xl border border-slate-300 bg-slate-300'}>
      <div className="flex shrink-0 items-center justify-between gap-2 bg-slate-900 px-2 py-1 text-white">
        <p className="px-2 text-sm font-semibold tabular-nums">{pdf ? `Page ${page} of ${pdf.numPages}` : title}</p>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Smaller" disabled={!pdf || zoom === 0} onClick={() => setZoom(zoom - 1)} className={round}><ZoomOut className="h-5 w-5" aria-hidden="true" /></button>
          <button type="button" aria-label="Larger" disabled={!pdf || zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)} className={round}><ZoomIn className="h-5 w-5" aria-hidden="true" /></button>
          {children}
          <button type="button" aria-label={isFull ? 'Close full screen' : 'Full screen'} onClick={() => setIsFull(!isFull)} className={round}>
            {isFull ? <Minimize2 className="h-5 w-5" aria-hidden="true" /> : <Maximize2 className="h-5 w-5" aria-hidden="true" />}
          </button>
          {close}
        </div>
      </div>
      <div ref={scroller} tabIndex={0} aria-label={`${title}, pages`} className="min-h-0 flex-1 overflow-auto p-2">
        {error ? (
          <div role="alert" className="mx-auto mt-10 max-w-sm space-y-3 rounded-2xl bg-white p-6 text-center text-sm text-slate-800">
            <p className="font-semibold">The PDF could not be opened. Check your internet and try again.</p>
            <button type="button" onClick={() => setAttempt((n) => n + 1)} className="min-h-11 rounded-xl bg-brand-600 px-5 font-bold text-white">Try again</button>
          </div>
        ) : !pdf ? (
          <p role="status" className="mt-16 flex items-center justify-center gap-2 text-sm font-semibold text-slate-800">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Opening the PDF{percent !== null && percent < 100 ? `, ${percent}%` : '...'}
          </p>
        ) : (
          <div className="w-max min-w-full space-y-3">
            {Array.from({ length: pdf.numPages }, (_, i) => (
              <Page key={i} pdf={pdf} number={i + 1} width={fit * ZOOMS[zoom]} ratio={ratio} root={scroller} onSeen={onSeen} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
