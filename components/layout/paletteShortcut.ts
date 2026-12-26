/** Opens the search window from anywhere. */
export const OPEN_PALETTE_EVENT = 'open-global-command-palette';

export const isPaletteShortcut = (e: KeyboardEvent) => (e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K');

/** Whether the student is typing somewhere, where the shortcut must not open the window. */
export function isTypingIn(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('input, textarea, [contenteditable="true"]'));
}
