// @vitest-environment node
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { groupTags, MIN_POSTS_FOR_SITEMAP_TAG } from "@shared/blog-tags";
import { injectRoutePrerender, parseRoutePrerender, routeKey, type RoutePrerender } from "@shared/route-prerender";
import { onRequest } from "../../../functions/_middleware";

const repoRoot = path.resolve(__dirname, "../../..");
const shell = readFileSync(path.join(repoRoot, "client/index.html"), "utf8");
const sitemap = readFileSync(path.join(repoRoot, "client/public/sitemap.xml"), "utf8");

const sitemapPaths = [...sitemap.matchAll(/<loc>https:\/\/cxlinux\.com([^<]*)<\/loc>/g)].map((m) => m[1] || "/");
/** Client-rendered routes in the sitemap: everything except "/" (own prerender) and the static /how-to pages. */
const spaPaths = sitemapPaths.filter((p) => p !== "/" && !p.startsWith("/how-to"));

function load(p: string): RoutePrerender {
  const file = path.join(repoRoot, "client/public/_prerender", `${routeKey(p)}.json`);
  expect(existsSync(file), `${p} has no prerender file (run npm run build:prerender and commit)`).toBe(true);
  const data = parseRoutePrerender(readFileSync(file, "utf8"));
  expect(data, `${p} prerender file is invalid`).not.toBeNull();
  return data!;
}

const words = (html: string) => html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;

describe("route prerender: committed output", () => {
  it("covers every client-rendered URL in the sitemap", () => {
    expect(spaPaths.length).toBeGreaterThan(20);
    for (const p of spaPaths) expect(load(p).path).toBe(p);
  });

  it("gives each page its own canonical, og:url and title in the served HTML", () => {
    const titles = new Set<string>();
    for (const p of spaPaths) {
      const html = injectRoutePrerender(shell, load(p));
      const url = `https://cxlinux.com${p}`;
      expect(html.match(/<link rel="canonical"/g)).toHaveLength(1);
      expect(html).toContain(`<link rel="canonical" href="${url}" />`);
      expect(html).toContain(`<meta property="og:url" content="${url}" />`);
      expect(html).toContain(`<meta name="twitter:url" content="${url}" />`);
      titles.add(html.match(/<title>([^<]*)<\/title>/)![1]);
    }
    expect(titles.size).toBe(spaPaths.length);
  });

  it("serves a real h1, internal links and body copy without JavaScript", () => {
    for (const p of spaPaths) {
      const { body } = load(p);
      expect(body.match(/<h1[\s>]/g), p).toHaveLength(1);
      const internal = new Set([...body.matchAll(/href="(\/[^"#?]*)"/g)].map((m) => m[1]));
      expect(internal.size, p).toBeGreaterThanOrEqual(3);
      expect(words(body), p).toBeGreaterThanOrEqual(100);
      if (p.startsWith("/blog/") && !p.startsWith("/blog/tag/")) expect(words(body), p).toBeGreaterThanOrEqual(300);
    }
  });

  it("does not leave animation start states in the markup", () => {
    for (const p of spaPaths) expect(load(p).body, p).not.toMatch(/style="[^"]*opacity:\s*0/);
  });

  it("is rebuilt when a blog post changes", () => {
    for (const p of spaPaths.filter((x) => /^\/blog\/[^/]+$/.test(x))) {
      const source = readFileSync(path.join(repoRoot, "content/blog", `${p.slice("/blog/".length)}.mdx`));
      expect(load(p).sourceHash, `${p}: run npm run build:prerender and commit`).toBe(createHash("sha256").update(source).digest("hex").slice(0, 16));
    }
  });
});

describe("sitemap tags", () => {
  it("groups tags case-insensitively under the most used spelling", () => {
    const groups = groupTags([["Linux", "AI"], ["linux"], ["linux", "devops"], ["DevOps"], ["DevOps"]]);
    expect(groups.find((g) => g.tag === "linux")?.count).toBe(3);
    expect(groups.find((g) => g.tag === "DevOps")?.count).toBe(3);
    expect(groups.filter((g) => g.tag.toLowerCase() === "devops")).toHaveLength(1);
  });

  it("lists each tag archive once, and only archives with more than one post", () => {
    const tagPaths = sitemapPaths.filter((p) => p.startsWith("/blog/tag/"));
    const lower = tagPaths.map((p) => decodeURIComponent(p).toLowerCase());
    expect(new Set(lower).size).toBe(lower.length);
    const posts = spaPaths.filter((p) => /^\/blog\/[^/]+$/.test(p));
    expect(posts.length).toBeGreaterThan(0);
    const counts = new Map<string, number>();
    for (const p of posts) {
      const src = readFileSync(path.join(repoRoot, "content/blog", `${p.slice(6)}.mdx`), "utf8");
      const tags = [...(src.match(/^tags: \[(.*)\]/m)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1].toLowerCase());
      for (const t of new Set(tags)) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    for (const t of lower) expect(counts.get(t.replace("/blog/tag/", "")) ?? 0).toBeGreaterThanOrEqual(MIN_POSTS_FOR_SITEMAP_TAG);
  });
});

describe("route prerender: injection", () => {
  const route: RoutePrerender = {
    path: "/blog/tag/ai",
    title: 'A "quoted" <title>',
    description: "Desc & more",
    ogType: "article",
    ogImage: "https://cxlinux.com/og/x.png",
    body: "<h1>Hi</h1>",
  };

  it("replaces head fields, escapes attributes and fills #root", () => {
    const html = injectRoutePrerender(shell, route);
    expect(html).toContain("<title>A &quot;quoted&quot; &lt;title&gt;</title>");
    expect(html).toContain('<meta name="description" content="Desc &amp; more" />');
    expect(html).toContain('<meta property="og:type" content="article" />');
    expect(html).toContain('<meta property="og:image" content="https://cxlinux.com/og/x.png" />');
    expect(html).toContain('<div id="root"><h1>Hi</h1></div>');
    expect(html).not.toContain('<link rel="canonical" href="https://cxlinux.com" />');
  });

  it("rejects anything that is not a prerender file", () => {
    expect(parseRoutePrerender(shell)).toBeNull();
    expect(parseRoutePrerender("{}")).toBeNull();
  });

  it("uses one key for tag spellings that differ only in case", () => {
    expect(routeKey("/blog/tag/DevOps")).toBe(routeKey("/blog/tag/devops"));
    expect(routeKey("/blog/tag/ai%20assistants")).toBe("blog-tag-ai-assistants");
  });
});

describe("Pages middleware: client-rendered routes", () => {
  const files: Record<string, string> = {
    "/_prerender/blog-what-is-cx-linux.json": JSON.stringify({ ...route(), path: "/blog/what-is-cx-linux" }),
    "/_prerender/blog-tag-devops.json": JSON.stringify({ ...route(), path: "/blog/tag/DevOps" }),
  };
  function route() {
    return { title: "T", description: "D", ogType: "article", body: "<h1>Hi</h1>" };
  }
  const assets = {
    fetch: async (req: Request | string) => {
      const p = new URL(typeof req === "string" ? req : req.url).pathname;
      if (p in files) return new Response(files[p], { headers: { "Content-Type": "application/json" } });
      // Like Cloudflare Pages: a missing file falls back to the app shell with status 200.
      return new Response(shell, { headers: { "Content-Type": "text/html", ETag: '"abc"' } });
    },
  };
  const ctx = (p: string, method = "GET") => {
    const request = new Request(`https://cxlinux.com${p}`, { method });
    return { request, env: { ASSETS: assets }, next: () => assets.fetch(request) };
  };

  it("serves a post with its own canonical and server-rendered copy", async () => {
    const res = await onRequest(ctx("/blog/what-is-cx-linux"));
    expect(res.status).toBe(200);
    const body = await res.text();
    expect(body).toContain('<link rel="canonical" href="https://cxlinux.com/blog/what-is-cx-linux" />');
    expect(body).toContain('<div id="root"><h1>Hi</h1></div>');
    expect(res.headers.get("ETag")).toBeNull();
    expect(res.headers.get("Strict-Transport-Security")).not.toBeNull();
  });

  it("points a differently-cased tag URL at the canonical spelling", async () => {
    const body = await (await onRequest(ctx("/blog/tag/DEVOPS"))).text();
    expect(body).toContain('<link rel="canonical" href="https://cxlinux.com/blog/tag/DevOps" />');
  });

  it("answers HEAD without a body", async () => {
    const res = await onRequest(ctx("/blog/what-is-cx-linux", "HEAD"));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe("");
  });

  it("serves the plain shell when no prerender file exists", async () => {
    const res = await onRequest(ctx("/blog/not-written-yet"));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe(shell);
  });
});
