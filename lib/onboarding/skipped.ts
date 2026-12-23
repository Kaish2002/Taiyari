const KEY = 'tb-questions-skipped';

/** "Skip for now" lasts until the student signs out or closes the tab. Storage can be blocked; then they are asked again. */
export function markQuestionsSkipped(isSkipped: boolean): void {
  try {
    if (isSkipped) sessionStorage.setItem(KEY, '1');
    else sessionStorage.removeItem(KEY);
  } catch {
    // Private mode without storage
  }
}

export function areQuestionsSkipped(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
