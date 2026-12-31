import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import ts from "typescript";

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

// Parses the source and returns a label for each <img> element that has no `alt`
// attribute. Reads real JSX attributes, so `data-alt` does not count as `alt`, a
// self-closing `<img/>` is checked, and a `>` inside a quoted value is harmless.
export function imgsMissingAlt(source: string, fileName = "file.tsx"): string[] {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const missing: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      if (node.tagName.getText(sf) === "img") {
        const hasAlt = node.attributes.properties.some(
          (p) => ts.isJsxAttribute(p) && p.name.getText(sf) === "alt",
        );
        if (!hasAlt) missing.push(node.getText(sf).slice(0, 70).replace(/\s+/g, " "));
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return missing;
}

describe("imgsMissingAlt scanner", () => {
  it("flags data-alt as missing alt", () => {
    expect(imgsMissingAlt('const a = <img src="/hero.webp" data-alt="Hero" />;')).toHaveLength(1);
  });
  it("flags a self-closing <img/> with no attributes", () => {
    expect(imgsMissingAlt("const a = <img/>;")).toHaveLength(1);
  });
  it("accepts alt when a quoted attribute contains >", () => {
    expect(imgsMissingAlt('const a = <img title="Desktop > laptop" src="/hero.webp" alt="Hero" />;')).toEqual([]);
  });
  it("flags a spread-only <img> because alt must be written out", () => {
    expect(imgsMissingAlt('const a = <img {...{ src: "/hero.webp" }} />;')).toHaveLength(1);
  });
  it("accepts alt={...} and alt=\"\"", () => {
    expect(imgsMissingAlt('const a = <div><img src={s} alt={t} /><img src="/x.svg" alt="" /></div>;')).toEqual([]);
  });
});

describe("image alt text", () => {
  it("every <img> in client/src has an alt attribute", () => {
    const missing: string[] = [];
    for (const file of files(root)) {
      for (const tag of imgsMissingAlt(readFileSync(file, "utf8"), file)) {
        missing.push(`${path.relative(root, file)}: ${tag}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
