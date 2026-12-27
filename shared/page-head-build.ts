import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import matter from "gray-matter";
import { PostFrontmatterSchema, type PostFrontmatter } from "../client/src/blog/schema";
import { seoConfigs } from "../client/src/lib/seo";
import { escapeHtml, renderBlocks } from "./howto/render";
import type { ShellPage } from "./page-head";

/** Build-time only (reads the file system); never import this from functions/. */

/**
 * Posts whose product claims are waiting for an owner decision (rollback, snapshots, sandboxing of
 * every command, fleet features,
 * certifications, commands that do not exist, CX Linux as a bootable system). They get the right title, description and canonical, but their
 * text and list summaries are not added to the served HTML until the claims are confirmed or corrected. Remove a slug to release it.
 */
export const BODY_ON_HOLD: ReadonlySet<string> = new Set([
  "ai-agent-shell-access-excessive-agency",
  "ai-assistants-linux-sysadmin-troubleshooting",
  "ai-ml-setup-5-minutes",
  "ansible-vs-ai-linux-server-automation",
  "cx-linux-2026-roadmap",
  "cx-linux-boot-failure-diagnostic-checklist",
  "cx-linux-package-manager-tutorial",
  "cx-linux-system-requirements-bare-metal-vm",
  "cx-linux-vs-ubuntu-ai-workloads",
  "cx-vs-warp-copilot-cli",
  "devops-guide-cx-linux",
  "how-we-built-cx",
  "linux-tasks-30-seconds",
  "local-vs-cloud-llm",
  "multi-server-fleet-management",
  "review-ai-generated-shell-commands",
  "sandboxed-execution-safety",
  "what-is-cx-linux",
]);

const WRAP = 'class="max-w-3xl mx-auto px-4 py-20 text-gray-300"';

interface Post {
  slug: string;
  fm: PostFrontmatter;
  body: string;
}

function loadPosts(root: string): Post[] {
  const dir = join(root, "content", "blog");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".mdx"))
    .flatMap((f) => {
      const { data, content } = matter(readFileSync(join(dir, f), "utf8"));
      const parsed = PostFrontmatterSchema.safeParse(data);
      if (!parsed.success || parsed.data.draft) return [];
      return [{ slug: f.replace(/\.mdx$/, ""), fm: parsed.data, body: content }];
    })
    .sort((a, b) => b.fm.publishedAt.localeCompare(a.fm.publishedAt) || a.slug.localeCompare(b.slug));
}

/** Turn the two MDX components the posts use into the Markdown that renderBlocks() reads. */
export function mdxToMarkdown(mdx: string): string {
  const md = mdx
    .replace(
      /<CxDemo\s+command=(?:\{`([\s\S]*?)`\}|'([^']*)'|"([^"]*)")\s+output=(?:\{`([\s\S]*?)`\}|"([^"]*)")\s*\/>/g,
      (_m, c1, c2, c3, o1, o2) => `\`\`\`text\n$ ${c1 ?? c2 ?? c3}\n${o1 ?? o2}\n\`\`\``,
    )
    .replace(/^<Callout[^>]*>\s*$/gm, "")
    .replace(/^<\/Callout>\s*$/gm, "");
  const prose = md.replace(/^(`{3,})[\s\S]*?^\1\s*$/gm, "");
  const left = prose.match(/^\s*<\/?[A-Z]\w*/m);
  if (left) throw new Error(`unsupported MDX component: ${left[0].trim()}`);
  return md;
}

/** renderBlocks() has no ordered lists, h4 or rules; render those here and hand it the rest. */
export function renderPostBody(mdx: string): string {
  const out: string[] = [];
  let plain: string[] = [];
  const flush = () => {
    if (plain.some((l) => l.trim())) out.push(renderBlocks(plain.join("\n"), ""));
    plain = [];
  };
  const lines = mdxToMarkdown(mdx).split("\n");
  let fence = "";
  for (let i = 0; i < lines.length; i++) {
    const mark = lines[i].match(/^(`{3,})/)?.[1];
    if (mark) fence = fence === "" ? mark : fence === mark ? "" : fence;
    if (fence || mark) {
      plain.push(lines[i]);
    } else if (/^---\s*$/.test(lines[i])) {
      flush();
    } else if (/^\d+\. /.test(lines[i])) {
      flush();
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) items.push(lines[i++].replace(/^\d+\. /, ""));
      i--;
      out.push(`<ol>${items.map((t) => `<li>${renderBlocks(t, "").replace(/^<p>|<\/p>$/g, "")}</li>`).join("")}</ol>`);
    } else {
      plain.push(lines[i]);
    }
  }
  flush();
  return out.join("\n");
}

const listPosts = (posts: Post[]) =>
  `<ul>${posts
    .map((p) => {
      const summary = BODY_ON_HOLD.has(p.slug) ? "" : `: ${escapeHtml(p.fm.description)}`;
      return `<li><a href="/blog/${p.slug}">${escapeHtml(p.fm.title)}</a>${summary}</li>`;
    })
    .join("")}</ul>`;

export function buildShellPages(root: string): Record<string, ShellPage> {
  const posts = loadPosts(root);
  const pages: Record<string, ShellPage> = {};

  const { gettingStarted, pricing, pricingFaq, faq, about, affiliates, blog, privacy, terms } = seoConfigs;
  for (const c of [gettingStarted, pricing, pricingFaq, faq, about, affiliates, privacy, terms, blog]) {
    pages[c.canonicalPath] = { title: c.title, description: c.description, canonicalPath: c.canonicalPath };
  }
  pages["/blog"].body = `<main ${WRAP}><h1>CX Linux Blog</h1>${listPosts(posts)}</main>`;

  for (const p of posts) {
    const path = `/blog/${p.slug}`;
    pages[path] = { title: `${p.fm.title} | CX Linux Blog`, description: p.fm.description, canonicalPath: path };
    if (!BODY_ON_HOLD.has(p.slug)) {
      pages[path].body =
        `<main ${WRAP}><article><h1>${escapeHtml(p.fm.title)}</h1>` +
        `<p><time datetime="${p.fm.publishedAt}">${p.fm.publishedAt}</time></p>` +
        `${renderPostBody(p.body)}</article><p><a href="/blog">All articles</a></p></main>`;
    }
  }

  // Tag pages match posts case-insensitively, exactly as client/src/blog/parse.ts does.
  for (const tag of Array.from(new Set(posts.flatMap((p) => p.fm.tags))).sort()) {
    const path = `/blog/tag/${encodeURIComponent(tag)}`;
    const tagged = posts.filter((p) => p.fm.tags.some((t) => t.toLowerCase() === tag.toLowerCase()));
    pages[path] = {
      title: `#${tag} Posts | CX Linux Blog`,
      description: `Browse all CX Linux blog posts tagged with "${tag}". Tutorials, guides, and technical deep-dives for AI-powered Linux engineering.`,
      canonicalPath: path,
      body: `<main ${WRAP}><h1>${escapeHtml(tag)}</h1>${listPosts(tagged)}</main>`,
    };
  }
  return pages;
}

export function renderShellPagesModule(pages: Record<string, ShellPage>): string {
  return (
    "// Generated by scripts/generate-page-head.ts — do not edit.\n" +
    'import type { ShellPage } from "./page-head";\n\n' +
    `export const SHELL_PAGES: Record<string, ShellPage> = ${JSON.stringify(pages, null, 2)};\n`
  );
}
