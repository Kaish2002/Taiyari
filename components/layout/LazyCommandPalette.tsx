'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { OPEN_PALETTE_EVENT, isPaletteShortcut, isTypingIn } from './paletteShortcut';

const GlobalCommandPalette = dynamic(() => import('./GlobalCommandPalette').then((m) => m.GlobalCommandPalette), { ssr: false });

/** Downloads the search window the first time it is opened. After that the window listens for itself. */
export function LazyCommandPalette() {
  const [isWanted, setIsWanted] = useState(false);

  useEffect(() => {
    if (isWanted) return;
    const open = () => setIsWanted(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isPaletteShortcut(e) || isTypingIn(e.target)) return;
      e.preventDefault();
      open();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_PALETTE_EVENT, open);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_PALETTE_EVENT, open);
    };
  }, [isWanted]);

  return isWanted ? <GlobalCommandPalette /> : null;
}
