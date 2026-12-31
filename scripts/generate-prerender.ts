import { createHash } from "crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import { createServer } from "vite";
import matter from "gray-matter";
import { groupTags, type TagGroup } from "../shared/blog-tags";
import {
  escapeAttr,
  fullTitle,
  PRERENDER_DIR,
  routeKey,
  SITE_URL,
  type RoutePrerender,
} from "../shared/route-prerender";

/**
 * Writes client/public/_prerender/<routeKey>.json for every indexable client-rendered route in the
 * sitemap (see shared/route-prerender.ts). Cloudflare Pages serves committed files only, so commit
 * the output; client/src/lib/route-prerender.test.ts fails when a blog post changes without it.
 *
 * Static pages are rendered from the real page components, so the copy cannot drift from what
 * visitors see until the page changes; re-run `npm run build:prerender` after editing one.
 */

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT = join(ROOT, "client", "public", "_prerender");

const STATIC_PAGES: Array<{ path: string; module: string; seo: string }> = [
  { path: "/getting-started", module: "/src/pages/getting-started.tsx", seo: "gettingStarted" },
  { path: "/pricing", module: "/src/pages/pricing/index.tsx", seo: "pricing" },
  { path: "/pricing/faq", module: "/src/pages/pricing/faq.tsx", seo: "pricingFaq" },
  { path: "/faq", module: "/src/pages/faq.tsx", seo: "faq" },
  { path: "/about", module: "/src/pages/about.tsx", seo: "about" },
  { path: "/affiliates", module: "/src/pages/affiliates.tsx", seo: "affiliates" },
  { path: "/privacy", module: "/src/pages/privacy.tsx", seo: "privacy" },
  { path: "/terms", module: "/src/pages/terms.tsx", seo: "terms" },
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const h = React.createElement;

/** Framer Motion renders its "initial" state (opacity 0, offset) into the markup; show the final state. */
function settle(html: string): string {
  return html.replace(/ style="([^"]*)"/g, (_m, style: string) => {
    const kept = style
      .split(";")
      .map((d) => d.trim())
      .filter((d) => d && !/^(opacity|transform|filter)\s*:/.test(d));
    return kept.length ? ` style="${kept.join(";")}"` : "";
  });
}

function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

async function main() {
  const server = await createServer({
    root: join(ROOT, "client"),
    configFile: join(ROOT, "vite.config.ts"),
    server: { middlewareMode: true },
    appType: "custom",
    logLevel: "error",
  });
  try {
    const load = (m: string) => server.ssrLoadModule(m) as Promise<any>;
    const { seoConfigs } = await load("/src/lib/seo.ts");
    const SiteHeader = (await load("/src/components/SiteHeader.tsx")).default;
    const Footer = (await load("/src/components/Footer.tsx")).default;
    const { getMDXComponents } = await load("/src/blog/mdxComponents.tsx");
    const { getAllPosts, getRelatedPosts } = await load("/src/blog/parse.ts");
    const authors: Array<{ id: string; name: string }> = JSON.parse(readFileSync(join(ROOT, "content", "authors.json"), "utf8"));

    const shellOf = (path: string, content: React.ReactNode) =>
      renderToStaticMarkup(
        h(
          Router as any,
          { ssrPath: path },
          h("div", { className: "min-h-screen bg-[#1E1E1E]" }, h(SiteHeader), h("main", { className: "pt-16" }, content)),
        ),
      );

    const results: RoutePrerender[] = [];

    // 1. Static pages: the real components.
    for (const page of STATIC_PAGES) {
      const mod = await load(page.module);
      const seo = seoConfigs[page.seo];
      if (!seo) throw new Error(`seoConfigs.${page.seo} is missing`);
      if (seo.canonicalPath !== page.path) throw new Error(`${page.seo}: canonicalPath ${seo.canonicalPath} != ${page.path}`);
      results.push({
        path: page.path,
        title: fullTitle(seo.title),
        description: seo.description,
        ogType: "website",
        body: settle(shellOf(page.path, h(mod.default))),
      });
    }

    // 2. Blog: index, posts, tags.
    const posts: Array<{ slug: string; frontmatter: any }> = (await getAllPosts()).filter((p: any) => !p.frontmatter.draft);
    const tags: TagGroup[] = groupTags(posts.map((p) => p.frontmatter.tags));
    const canonicalTag = (t: string) => tags.find((g) => g.tag.toLowerCase() === t.toLowerCase())?.tag ?? t;
    const link = (href: string, text: string) => `<a href="${escapeAttr(href)}" class="text-[#00FF9F] hover:underline">${esc(text)}</a>`;
    const postItem = (p: { slug: string; frontmatter: any }) =>
      `<li class="mb-4"><h3 class="text-lg font-semibold text-white">${link(`/blog/${p.slug}`, p.frontmatter.title)}</h3><p class="text-sm text-gray-400">${formatDate(p.frontmatter.publishedAt)} · ${esc(p.frontmatter.description)}</p></li>`;
    const tagLinks = (list: string[]) => [...new Set(list.map(canonicalTag))].map((t) => link(`/blog/tag/${encodeURIComponent(t)}`, `#${t}`)).join(" · ");
    const withFooter = (path: string, kind: string, inner: string) =>
      settle(
        renderToStaticMarkup(
          h(
            Router as any,
            { ssrPath: path },
            h(
              "div",
              { className: "min-h-screen bg-[#1E1E1E]" },
              h(SiteHeader),
              h(
                "main",
                { className: "pt-16" },
                h("div", { className: "max-w-4xl mx-auto px-4 py-12 text-gray-300", "data-prerender": kind, dangerouslySetInnerHTML: { __html: inner } }),
                h(Footer),
              ),
            ),
          ),
        ),
      );

    const blogSeo = seoConfigs.blog;
    results.push({
      path: "/blog",
      title: fullTitle(blogSeo.title),
      description: blogSeo.description,
      ogType: "website",
      body: withFooter(
        "/blog",
        "blog-index",
        `<h1 class="text-4xl font-bold text-white mb-4">CX Linux Blog</h1>
<p class="text-gray-400 mb-8">${esc(blogSeo.description)}</p>
<h2 class="text-2xl font-bold text-white mb-4">All posts</h2>
<ul class="list-none p-0 mb-10">${posts.map(postItem).join("\n")}</ul>
<h2 class="text-2xl font-bold text-white mb-4">Browse by topic</h2>
<p class="text-sm leading-8">${tags.map((t) => `${link(`/blog/tag/${encodeURIComponent(t.tag)}`, `#${t.tag}`)} (${t.count})`).join(" · ")}</p>
<p class="mt-8 text-sm">${link("/how-to", "Linux how-to guides")} · ${link("/getting-started", "Get started with CX Linux")}</p>`,
      ),
    });

    for (const post of posts) {
      const fm = post.frontmatter;
      const file = join(ROOT, "content", "blog", `${post.slug}.mdx`);
      const mod = await load(`/@fs${file}`);
      const content = renderToStaticMarkup(h(mod.default, { components: getMDXComponents(post.slug) }));
      const related: Array<{ slug: string; frontmatter: any }> = await getRelatedPosts(post, 3);
      const author = authors.find((a) => a.id === fm.author) ?? authors[0];
      const rawImage: string = fm.ogImage ?? `/og/${post.slug}.png`;
      const inner = `<nav aria-label="Breadcrumb" class="text-sm text-gray-500 mb-6">${link("/", "Home")} / ${link("/blog", "Blog")}</nav>
<article>
<header class="mb-8">
<h1 class="text-3xl md:text-4xl font-bold text-white mb-3">${esc(fm.title)}</h1>
<p class="text-sm text-gray-500">By ${esc(author.name)} · ${formatDate(fm.publishedAt)}${fm.updatedAt ? ` · Updated ${formatDate(fm.updatedAt)}` : ""}</p>
</header>
<div class="prose prose-invert max-w-none">${content}</div>
<footer class="mt-10 border-t border-white/10 pt-6">
<p class="text-sm leading-8">Topics: ${tagLinks(fm.tags)}</p>
</footer>
</article>
<aside class="mt-10"><h2 class="text-xl font-bold text-white mb-3">Related posts</h2><ul class="list-none p-0">${related.map(postItem).join("\n")}</ul>
<p class="text-sm">${link("/blog", "All CX Linux blog posts")} · ${link("/how-to", "Linux how-to guides")}</p></aside>`;
      results.push({
        path: `/blog/${post.slug}`,
        title: fullTitle(`${fm.title} | CX Linux Blog`),
        description: fm.description,
        ogType: "article",
        ogImage: rawImage.startsWith("/") ? `${SITE_URL}${rawImage}` : rawImage,
        body: withFooter(`/blog/${post.slug}`, "blog-post", inner),
        sourceHash: createHash("sha256").update(readFileSync(file)).digest("hex").slice(0, 16),
      });
    }

    for (const { tag } of tags) {
      const tagged = posts.filter((p) => p.frontmatter.tags.some((t: string) => t.toLowerCase() === tag.toLowerCase()));
      const others = tags.filter((t) => t.tag !== tag).slice(0, 8).map((t) => t.tag);
      results.push({
        path: `/blog/tag/${encodeURIComponent(tag)}`,
        title: fullTitle(`#${tag} Posts | CX Linux Blog`),
        description: `Browse all CX Linux blog posts tagged with "${tag}". Tutorials, guides, and technical deep-dives for AI-powered Linux engineering.`,
        ogType: "website",
        body: withFooter(
          `/blog/tag/${encodeURIComponent(tag)}`,
          "blog-tag",
          `<nav aria-label="Breadcrumb" class="text-sm text-gray-500 mb-6">${link("/", "Home")} / ${link("/blog", "Blog")}</nav>
<h1 class="text-3xl md:text-4xl font-bold text-white mb-2">${esc(tag)}</h1>
<p class="text-gray-400 mb-8">${tagged.length} ${tagged.length === 1 ? "post" : "posts"} tagged "${esc(tag)}".</p>
<ul class="list-none p-0 mb-10">${tagged.map(postItem).join("\n")}</ul>
<p class="text-sm leading-8">More topics: ${tagLinks(others)}</p>
<p class="text-sm">${link("/blog", "All CX Linux blog posts")}</p>`,
        ),
      });
    }

    // Write.
    mkdirSync(OUT, { recursive: true });
    const seen = new Map<string, string>();
    for (const r of results) {
      const key = routeKey(r.path);
      if (seen.has(key)) throw new Error(`route key collision: ${r.path} and ${seen.get(key)}`);
      seen.set(key, r.path);
      if (!/<h1[\s>]/.test(r.body)) throw new Error(`${r.path}: prerendered body has no h1`);
      writeFileSync(join(OUT, `${key}.json`), `${JSON.stringify(r)}\n`);
    }
    for (const stale of readdirSync(OUT)) if (!seen.has(stale.replace(/\.json$/, ""))) rmSync(join(OUT, stale));
    console.log(`✓ ${results.length} routes in client/public${PRERENDER_DIR}`);
  } finally {
    await server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
