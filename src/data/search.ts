/**
 * Site search, built by Pagefind after `astro build` (`npm run build` runs
 * `pagefind --site dist`). Base.astro marks each page's <main> as the text to
 * index and tags the page with two filters from its path, so a new page is
 * searchable, and scoped, with nothing added:
 *
 *   section  Start here, Packages or Blog: the scopes /search offers;
 *   package  the package a /s/<tin>/... page belongs to, for its own search.
 */
export const SECTIONS = ["Start here", "Packages", "Blog"] as const;

export function scopeOf(path: string): { section: string; tin?: string } {
  const p = path.replace(/\/$/, "") || "/";
  const tin = p.match(/^\/s\/([^/]+)/)?.[1];
  if (tin || p === "/packages" || p === "/performance") return { section: "Packages", tin };
  if (p.startsWith("/blog")) return { section: "Blog" };
  return { section: "Start here" };
}

/** Pages left out of the index. */
export const unindexed = (path: string): boolean => /^\/(404|search)\/?$/.test(path);
