/**
 * The one menu link for the current admin page. Some paths are the start of others
 * (/admin/questions and /admin/questions/import), so the longest match wins; /admin
 * matches only itself.
 */
export function findActiveNavHref(hrefs: string[], pathname: string): string | null {
  const matches = hrefs.filter((href) => pathname === href || (href !== '/admin' && pathname.startsWith(`${href}/`)));
  return matches.sort((a, b) => b.length - a.length)[0] ?? null;
}
