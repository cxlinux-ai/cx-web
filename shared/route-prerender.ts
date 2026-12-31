/**
 * Per-route head and body for the client-rendered pages.
 *
 * Every SPA route is served from the same `client/index.html` shell, whose head says the page is
 * the homepage (canonical, og:url, title, description) and whose `#root` is empty. Crawlers that do
 * not run JavaScript therefore saw 74 sitemap URLs that all claimed `https://cxlinux.com` as their
 * canonical and had no copy (SEOAST sitemap_non_canonical_urls, ai_ineligible_pages).
 *
 * `scripts/generate-prerender.ts` renders each indexable SPA route once and commits the result to
 * `client/public/_prerender/<routeKey>.json`. The Pages middleware fetches that file and calls
 * `injectRoutePrerender` on the shell. React's `createRoot` replaces the injected markup on mount,
 * the same way the homepage prerender works.
 *
 * Pure functions only: the Pages Function, the generator and the tests all share this file.
 */

export const PRERENDER_DIR = "/_prerender/";
export const SITE_URL = "https://cxlinux.com";

export interface RoutePrerender {
  /** Canonical path as listed in the sitemap, e.g. "/blog/what-is-cx-linux". */
  path: string;
  /** Full <title> text. */
  title: string;
  description: string;
  ogType: "website" | "article";
  /** Absolute URL; the shell's default image is kept when omitted. */
  ogImage?: string;
  /** HTML placed inside <div id="root">. */
  body: string;
  /** Hash of the source file the body came from (blog posts), for the drift test. */
  sourceHash?: string;
}

/** File-name-safe key for a pathname. Case-insensitive, so /blog/tag/AI and /blog/tag/ai share one. */
export function routeKey(pathname: string): string {
  let decoded = pathname;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    /* keep the raw path */
  }
  const key = decoded
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return key || "home";
}

export function escapeAttr(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Mirrors updateSEO in client/src/lib/seo.ts so the served title equals the one JavaScript sets. */
export function fullTitle(title: string): string {
  return title.includes("CX") ? title : `${title} | CX Linux`;
}

function setMeta(html: string, attr: "name" | "property", key: string, value: string): string {
  const re = new RegExp(`(<meta ${attr}="${key}" content=")[^"]*(" ?/?>)`);
  return html.replace(re, (_m, a: string, b: string) => `${a}${escapeAttr(value)}${b}`);
}

export function injectRoutePrerender(shell: string, route: RoutePrerender): string {
  const url = `${SITE_URL}${route.path}`;
  const title = escapeAttr(route.title);
  let html = shell
    .replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`)
    .replace(/(<link rel="canonical" href=")[^"]*(")/, (_m, a: string, b: string) => `${a}${url}${b}`)
    .replace(/<div id="root"><\/div>/, () => `<div id="root">${route.body}</div>`);
  html = setMeta(html, "name", "description", route.description);
  html = setMeta(html, "property", "og:url", url);
  html = setMeta(html, "property", "og:type", route.ogType);
  html = setMeta(html, "property", "og:title", route.title);
  html = setMeta(html, "property", "og:description", route.description);
  html = setMeta(html, "name", "twitter:url", url);
  html = setMeta(html, "name", "twitter:title", route.title);
  html = setMeta(html, "name", "twitter:description", route.description);
  if (route.ogImage) {
    html = setMeta(html, "property", "og:image", route.ogImage);
    html = setMeta(html, "name", "twitter:image", route.ogImage);
  }
  return html;
}

/** Validates a fetched JSON file. Returns null for anything else (e.g. the asset server's index.html fallback). */
export function parseRoutePrerender(text: string): RoutePrerender | null {
  try {
    const data = JSON.parse(text) as Partial<RoutePrerender>;
    if (
      typeof data.path === "string" &&
      data.path.startsWith("/") &&
      typeof data.title === "string" &&
      typeof data.description === "string" &&
      (data.ogType === "website" || data.ogType === "article") &&
      typeof data.body === "string" &&
      data.body.length > 0
    ) {
      return data as RoutePrerender;
    }
  } catch {
    /* not JSON */
  }
  return null;
}
