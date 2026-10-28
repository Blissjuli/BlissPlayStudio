import { describe, expect, it } from "vitest";
import {
  buildPreviewDocument,
  buildWebsiteDocument,
  compileProject,
} from "@/lib/lab/compile";
import {
  MAX_BLOCKS,
  MAX_IMAGE_CHARS,
  escapeHtml,
  safeCssColor,
  safeCssValue,
  safeImageSrc,
  safeUrl,
} from "@/lib/lab/safety";
import { sanitizeProject } from "@/lib/lab/project";
import { makeLabBlock } from "@/lib/lab/registry";
import type { LabBlock, LabProject } from "@/lib/lab/types";

let counter = 0;

function block(type: string, fields: Record<string, string> = {}): LabBlock {
  const made = makeLabBlock(type, `b_safe_${(counter += 1)}`);
  if (!made) throw new Error(`Unknown block type: ${type}`);
  made.fields = { ...made.fields, ...fields };
  return made;
}

function project(blocks: LabBlock[]): LabProject {
  return { version: 1, title: "Safety", blocks };
}

const TINY_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==";

describe("Code Lab safety", () => {
  it("escapes HTML text and attributes", () => {
    expect(escapeHtml('<script>alert("x")</script>')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;"
    );

    const compiled = compileProject(
      project([
        block("html_heading", { text: '<img src=x onerror="alert(1)">' }),
        block("html_image", {
          src: TINY_PNG,
          alt: '"><script>alert(2)</script>',
          filename: "x.png",
        }),
      ])
    );
    expect(compiled.html.text).not.toContain("<script>");
    expect(compiled.html.text).not.toContain("<img src=x");
    expect(compiled.html.text).toContain("&lt;img src=x");
  });

  it("refuses unsafe link destinations", () => {
    expect(safeUrl("javascript:alert(1)")).toBe("#");
    expect(safeUrl("https://example.com")).toBe("https://example.com");
    const compiled = compileProject(
      project([
        block("html_link", {
          href: 'javascript:alert(1)',
          text: "Nope",
        }),
      ])
    );
    expect(compiled.html.text).toContain('href="#"');
    expect(compiled.html.text).not.toContain("javascript:");
  });

  it("accepts only local image data URLs with sane sizes", () => {
    expect(safeImageSrc(TINY_PNG)).toBe(TINY_PNG);
    expect(safeImageSrc("https://example.com/cat.png")).toBe("");
    expect(safeImageSrc("javascript:alert(1)")).toBe("");
    expect(safeImageSrc("data:image/svg+xml;base64,AAAA")).toBe("");
    expect(
      safeImageSrc("data:image/png;base64," + "A".repeat(MAX_IMAGE_CHARS))
    ).toBe("");
  });

  it("keeps CSS values from closing their rule", () => {
    const value = safeCssValue("red; } body { display:none");
    expect(value).not.toMatch(/[{};]/);
    expect(value).toContain("body");
    expect(safeCssColor("#ff0000")).toBe("#ff0000");
    expect(safeCssColor("url(javascript:alert(1))")).toBe("#ff8c1a");
  });

  it("escapes inline script/style closers in built documents", () => {
    const js = 'alert("</script><script>alert(1)</script>");';
    const css = 'body::after { content: "</style><script>alert(1)</script>"; }';
    const preview = buildPreviewDocument("<h1>Hi</h1>", css, js);
    const website = buildWebsiteDocument("<h1>Hi</h1>", css, js, "T");

    for (const doc of [preview, website]) {
      expect(doc).not.toContain("</script><script>");
      expect(doc).not.toContain("</style><script>");
      expect(doc).toContain("<\\/script>");
      expect(doc).toContain("<\\/style>");
    }
  });

  it("caps the number of blocks", () => {
    const blocks = Array.from({ length: MAX_BLOCKS + 40 }, () =>
      block("html_heading")
    );
    const clean = sanitizeProject(project(blocks));
    expect(clean.blocks.length).toBe(MAX_BLOCKS);
  });

  it("caps repeat counts and wait delays at the project boundary", () => {
    const clean = sanitizeProject(
      project([block("js_repeat", { times: "999" }), block("js_wait", { ms: "999999" })])
    );
    expect(clean.blocks[0].fields.times).toBe("50");
    expect(clean.blocks[1].fields.ms).toBe("10000");
  });
});
