'use client';

import { useEffect, useRef, useState } from 'react';
import type Katex from 'katex';

type KatexModule = typeof Katex;

// KaTeX is large (77 KB), so browsers get it only when a formula has to be drawn there. The server
// has already drawn the formulas of the page it sends. The build drops the require() from browser code.
const serverKatex: KatexModule | null = typeof window === 'undefined' ? require('katex') : null;

let browserKatex: KatexModule | null = null;
let loading: Promise<KatexModule> | null = null;
function loadKatex() {
  loading ??= import('katex').then(
    (module) => (browserKatex = module.default),
    (error) => {
      // The next formula tries again
      loading = null;
      throw error;
    }
  );
  return loading;
}

const draw = (katex: KatexModule, math: string, displayMode: boolean) => {
  try {
    return katex.renderToString(math, { displayMode, throwOnError: false });
  } catch {
    return '';
  }
};

interface Props {
  math: string;
  displayMode?: boolean;
  className?: string;
}

/** One formula. Give it a `key` that holds `math`: a mounted formula is not redrawn. */
export function MathFormula({ math, displayMode = false, className }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const katex = serverKatex || browserKatex;
  // One object for as long as the formula is mounted: React writes the HTML again whenever it gets
  // a new object, which would clear a formula that the server or the effect below has drawn
  const [html] = useState(() => ({ __html: katex ? draw(katex, math, displayMode) : '' }));

  useEffect(() => {
    const span = ref.current;
    if (!span) return;
    if (span.childNodes.length > 0) {
      // Drawn already. Fetch KaTeX once the page is idle, so that a solution opens without a wait.
      if (!browserKatex) whenIdle(() => loadKatex().catch(() => {}));
      return;
    }
    let isCurrent = true;
    const show = (content: string) => {
      if (!isCurrent) return;
      if (content) span.innerHTML = content;
      else span.textContent = math;
    };
    loadKatex().then((loaded) => show(draw(loaded, math, displayMode)), () => show(''));
    return () => {
      isCurrent = false;
    };
  }, [math, displayMode]);

  // The browser's first render may be empty where the server's was not; React keeps the server's
  return <span ref={ref} className={className} suppressHydrationWarning dangerouslySetInnerHTML={html} />;
}

let isIdleLoadPlanned = false;
function whenIdle(task: () => void) {
  if (isIdleLoadPlanned) return;
  isIdleLoadPlanned = true;
  if ('requestIdleCallback' in window) window.requestIdleCallback(task, { timeout: 8000 });
  else setTimeout(task, 3000);
}
