// @vitest-environment node
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { SHELL_PAGES } from "@shared/page-head.generated";
import { BODY_ON_HOLD, buildShellPages, mdxToMarkdown, renderPostBody, renderShellPagesModule } from "@shared/page-head-build";
import { onRequest } from "../../../functions/_middleware";

const root = path.resolve(__dirname, "../../..");
const shell = readFileSync(path.join(root, "client/index.html"), "utf8");
const assets = {
  fetch: async (req: Request | string) => {
    const { pathname } = new URL(typeof req === "string" ? req : req.url);
    return pathname === "/index.html"
      ? new Response(shell, { headers: { "Content-Type": "text/html", ETag: '"abc"' } })
      : new Response("nope", { status: 404 });
  },
};
const get = (p: string, method = "GET") => {
  const request = new Request(`https://cxlinux.com${p}`, { method });
  return onRequest({ request, env: { ASSETS: assets }, next: () => assets.fetch(request) });
};
const canonicals = (html: string) => [...html.matchAll(/rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);

describe("page head", () => {
  it("is generated from the current sources", () => {
    expect(readFileSync(path.join(root, "shared/page-head.generated.ts"), "utf8")).toBe(
      renderShellPagesModule(buildShellPages(root)),
    );
  });

  it("serves every sitemap page with its own title and canonical", async () => {
    const sitemap = readFileSync(path.join(root, "client/public/sitemap.xml"), "utf8");
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    const shellUrls = urls.filter((u) => u !== "/" && !u.startsWith("/how-to"));
    expect(shellUrls.length).toBeGreaterThan(70);
    const titles = new Set<string>();
    for (const u of shellUrls) {
      const res = await get(u);
      const html = await res.text();
      expect(res.status, u).toBe(200);
      expect(canonicals(html), u).toEqual([`https://cxlinux.com${u}`]);
      const title = html.match(/<title>([^<]*)<\/title>/)![1];
      expect(title, u).not.toBe("CX Linux - AI-Native Operating System");
      titles.add(title);
      expect(res.headers.get("ETag"), u).toBeNull();
    }
    expect(titles.size).toBe(shellUrls.length);
  });

  it("serves the article text, except for posts on hold", async () => {
    for (const slug of Object.keys(SHELL_PAGES).filter((p) => /^\/blog\/[^/]+$/.test(p)).map((p) => p.slice(6))) {
      const html = await (await get(`/blog/${slug}`)).text();
      expect(html.includes("<article>"), slug).toBe(!BODY_ON_HOLD.has(slug));
    }
    for (const slug of BODY_ON_HOLD) expect(SHELL_PAGES[`/blog/${slug}`], slug).toBeDefined();
  });

  it("does not present unlisted routes or 404s as the homepage", async () => {
    for (const p of ["/account", "/blog/no-such-post", "/blog/toString", "/constructor"]) {
      expect(canonicals(await (await get(p)).text()), p).toEqual(p === "/constructor" ? ["https://cxlinux.com"] : []);
    }
    expect(canonicals(await (await get("/pricing/checkout?plan=pro")).text())).toEqual([]);
    expect(await (await get("/pricing", "HEAD")).text()).toBe("");
  });
});

describe("post rendering", () => {
  it("escapes HTML and keeps $ and code intact", () => {
    const html = renderPostBody('Costs $1 & <b>x</b>\n\n1. one `a<b`\n2. two\n\n```bash\n1. not a list\n---\necho "$&"\n```');
    expect(html).toContain("Costs $1 &amp; &lt;b&gt;x&lt;/b&gt;");
    expect(html).toContain("<ol><li>one <code>a&lt;b</code></li><li>two</li></ol>");
    expect(html).toContain("1. not a list\n---\necho &quot;$&amp;&quot;");
  });
  it("refuses a component it cannot render", () => {
    expect(() => mdxToMarkdown("<NewThing />")).toThrow(/unsupported/);
  });
});
