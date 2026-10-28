import { describe, expect, it } from "vitest";
import { compileProject } from "@/lib/lab/compile";
import { LAB_BLOCKS, makeLabBlock } from "@/lib/lab/registry";
import type { LabBlock, LabProject } from "@/lib/lab/types";

let counter = 0;

function block(
  type: string,
  fields: Record<string, string> = {},
  children: LabBlock[] = [],
  elseChildren?: LabBlock[]
): LabBlock {
  const made = makeLabBlock(type, `b_test_${(counter += 1)}`);
  if (!made) throw new Error(`Unknown block type: ${type}`);
  made.fields = { ...made.fields, ...fields };
  made.children = children;
  if (elseChildren) made.elseChildren = elseChildren;
  return made;
}

function project(blocks: LabBlock[], title = "Test page"): LabProject {
  return { version: 1, title, blocks };
}

describe("Code Lab block generators", () => {
  it("emits code for every registry block", () => {
    const missing: string[] = [];
    for (const def of LAB_BLOCKS) {
      const compiled = compileProject(
        project([block("html_heading", { text: "Test" }), block(def.type)])
      );
      if (!compiled[def.category].text.trim()) missing.push(def.type);
    }
    expect(missing).toEqual([]);
  });

  it("escapes heading text instead of injecting markup", () => {
    const compiled = compileProject(
      project([block("html_heading", { text: "Hi & <bye>" })])
    );
    expect(compiled.html.text).toBe("<h1>Hi &amp; &lt;bye&gt;</h1>");
    expect(compiled.html.text).not.toContain("<bye>");
  });

  it("attaches CSS to a unique tag and a duplicated tag path", () => {
    const one = compileProject(
      project([
        block("html_heading", { text: "One" }),
        block("css_color", { color: "#ff0000" }),
      ])
    );
    expect(one.css.text).toContain("h1 {");
    expect(one.css.text).toContain("color: #ff0000;");

    const two = compileProject(
      project([
        block("html_heading", { text: "One" }),
        block("html_heading", { text: "Two" }),
        block("css_background", { color: "#00ff00" }),
      ])
    );
    expect(two.css.text).toContain("h1:nth-of-type(2) {");
    expect(two.css.text).toContain("background: #00ff00;");
  });

  it("keeps styles after a wrapper attached to the wrapper", () => {
    const form = block(
      "html_form",
      {},
      [block("html_input"), block("html_button", { text: "Go" })]
    );
    const compiled = compileProject(
      project([form, block("css_background", { color: "#cafeba" })])
    );
    expect(compiled.css.text).toContain("form {");
    expect(compiled.css.text).toContain("background: #cafeba;");
    expect(compiled.css.text).not.toContain("button {");
  });

  it("nests a loop and indents the child exactly once per level", () => {
    const compiled = compileProject(
      project([
        block("html_heading"),
        block(
          "js_repeat",
          { times: "3" },
          [block("js_console", { text: "Beat" })]
        ),
      ])
    );
    const lines = compiled.js.lines.map((line) => line.text);
    expect(lines).toContain("for (let i = 0; i < 3; i++) {");
    expect(lines).toContain('  console.log("Beat");');
    expect(lines).toContain("}");
  });

  it("caps loop counts and wait times even in a hand-edited project", () => {
    const compiled = compileProject(
      project([
        block("html_heading"),
        block("js_repeat", { times: "999" }),
        block("js_wait", { ms: "999999" }),
      ])
    );
    expect(compiled.js.text).toContain("i < 50");
    expect(compiled.js.text).not.toContain("i < 999");
    expect(compiled.js.text).toContain("}, 10000);");
    expect(compiled.js.text).not.toContain("999999");
  });

  it("emits the media query's inner target rule", () => {
    const compiled = compileProject(
      project([
        block("html_heading"),
        block(
          "css_media",
          { width: "600" },
          [block("css_font_size", { size: "20" })]
        ),
      ])
    );
    expect(compiled.css.text).toContain("@media (max-width: 600px) {");
    expect(compiled.css.text).toContain("  h1 {");
    expect(compiled.css.text).toContain("    font-size: 20px;");
  });

  it("emits an if/else with both bodies", () => {
    const compiled = compileProject(
      project([
        block("html_heading"),
        block(
          "js_if",
          { name: "score", operator: ">", value: "10" },
          [block("js_alert", { text: "Win" })],
          [block("js_alert", { text: "Try again" })]
        ),
      ])
    );
    expect(compiled.js.text).toContain("if (score > 10) {");
    expect(compiled.js.text).toContain('alert("Win");');
    expect(compiled.js.text).toContain("} else {");
    expect(compiled.js.text).toContain('alert("Try again");');
  });

  it("line ownership points back to the source blocks", () => {
    const heading = block("html_heading");
    const color = block("css_color", { color: "#123456" });
    const compiled = compileProject(project([heading, color]));
    expect(compiled.blockLines[heading.id].html.length).toBe(1);
    expect(compiled.blockLines[color.id].css.length).toBeGreaterThan(0);
  });

  it("includes a full index.html with the page title", () => {
    const compiled = compileProject(
      project([block("html_heading")], "Robots & Rockets")
    );
    expect(compiled.indexHtml.startsWith("<!doctype html>")).toBe(true);
    expect(compiled.indexHtml).toContain("<title>Robots &amp; Rockets</title>");
    expect(compiled.indexHtml).toContain("<h1>");
  });
});
