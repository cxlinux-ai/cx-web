import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

// Every <img> in the site must have an alt attribute: a description for a meaningful
// picture, alt="" for a decorative one. A missing attribute makes a screen reader read
// the file name and gives image search nothing to go on.

const root = path.resolve(__dirname, "..");

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return p.endsWith(".tsx") ? [p] : [];
  });
}

describe("image alt text", () => {
  it("every <img> in client/src has an alt attribute", () => {
    const missing: string[] = [];
    for (const file of files(root)) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/<img(?=\s)/g)) {
        let depth = 0;
        let i = m.index! + m[0].length;
        for (; i < src.length; i++) {
          const c = src[i];
          if (c === "{") depth++;
          else if (c === "}") depth--;
          else if (c === ">" && depth === 0) break;
        }
        const tag = src.slice(m.index!, i + 1);
        if (!/\balt\s*=/.test(tag)) missing.push(`${path.relative(root, file)}: ${tag.slice(0, 70).replace(/\s+/g, " ")}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
