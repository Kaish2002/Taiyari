/**
 * Picks the one sidebar link that matches the current admin URL.
 *
 * Several links share a path and differ only by ?tab= (the Exam Content Hub tabs),
 * and some paths are prefixes of others (/admin/pyqs vs /admin/pyqs/manage), so a
 * plain startsWith check highlights the wrong item or several at once.
 * Rules: the longest matching path wins; a link with ?tab= only matches that tab
 * and beats the tab-less link to the same path; /admin matches only itself.
 */
export function findActiveNavHref(hrefs: string[], pathname: string, currentTab: string | null): string | null {
  let best: { href: string; score: number } | null = null;

  for (const href of hrefs) {
    const [path, query = ''] = href.split('?');
    const tab = new URLSearchParams(query).get('tab');

    const pathMatches = path === '/admin' ? pathname === '/admin' : pathname === path || pathname.startsWith(`${path}/`);
    if (!pathMatches) continue;
    if (tab && tab !== currentTab) continue;

    const score = path.length * 10 + (tab ? 5 : 0);
    if (!best || score > best.score) best = { href, score };
  }

  return best?.href ?? null;
}
