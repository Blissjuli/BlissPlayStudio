import { describe, expect, it } from "vitest";
import { compileProject } from "@/lib/lab/compile";
import { parseCodeToProject } from "@/lib/lab/parse";
import { findBlockLocation, nearestHtmlAbove } from "@/lib/lab/project";
import { makeLabBlock } from "@/lib/lab/registry";
import type { LabBlock, LabProject } from "@/lib/lab/types";

let counter = 0;

function block(
  type: string,
  fields: Record<string, string> = {},
  children: LabBlock[] = [],
  elseChildren?: LabBlock[]
): LabBlock {
  const made = makeLabBlock(type, `b_parse_${(counter += 1)}`);
  if (!made) throw new Error(`Unknown block type: ${type}`);
  made.fields = { ...made.fields, ...fields };
  made.children = children;
  if (elseChildren) made.elseChildren = elseChildren;
  return made;
}

function project(blocks: LabBlock[]): LabProject {
  return { version: 1, title: "Round trip", blocks };
}

function types(blocks: LabBlock[]): string[] {
  return blocks.map((item) => item.type);
}

describe("Code Lab reverse parser", () => {
  it("parses HTML, including wrapped landmarks", () => {
    const result = parseCodeToProject({
      html: '<section><h1>Hello</h1><p>Some <strong>words</strong></p></section><button>Go</button>',
    });
    expect(types(result.project.blocks)).toEqual(["html_section", "html_button"]);
    expect(types(result.project.blocks[0].children)).toEqual([
      "html_heading",
      "html_paragraph",
    ]);
    expect(result.project.blocks[0].children[0].fields.text).toBe("Hello");
  });

  it("restores CSS declarations, hover wrappers and media queries", () => {
    const result = parseCodeToProject({
      html: "<h1>Title</h1><button>Go</button>",
      css: `
        h1 { color: #ff0000; }
        button:hover { transform: translateY(-4px); }
        @media (max-width: 600px) {
          h1 { font-size: 20px; }
        }
      `,
    });

    const heading = result.project.blocks[0];
    const button = result.project.blocks.find(
      (item) => item.type === "html_button"
    );
    expect(heading.type).toBe("html_heading");
    expect(button?.type).toBe("html_button");

    const headingLocation = findBlockLocation(result.project.blocks, heading.id);
    const afterHeading = headingLocation?.list[headingLocation.index + 1];
    expect(afterHeading?.type).toBe("css_color");
    expect(afterHeading?.fields.color).toBe("#ff0000");

    const hover = result.project.blocks.find((item) => item.type === "css_hover");
    expect(hover?.children[0].type).toBe("css_transform");

    const media = result.project.blocks.find((item) => item.type === "css_media");
    expect(media?.fields.width).toBe("600");
    expect(media?.children[0].type).toBe("css_font_size");
  });

  it("restores an event listener and the blocks nested inside it", () => {
    const result = parseCodeToProject({
      html: "<button>Tap me</button>",
      js: `document.querySelector("button").addEventListener("click", function () {
  alert("Hi");
  for (let i = 0; i < 3; i++) {
    console.log("Beat");
  }
});`,
    });
    const button = result.project.blocks[0];
    const event = result.project.blocks.find((item) => item.type === "js_event");
    expect(event?.fields.event).toBe("click");
    expect(types(event?.children ?? [])).toEqual(["js_alert", "js_repeat"]);
    expect(types(event?.children[1].children ?? [])).toEqual(["js_console"]);
    expect(nearestHtmlAbove(result.project, event!.id)?.blockId).toBe(button.id);
  });

  it("restores a class, constructor, method and object", () => {
    const result = parseCodeToProject({
      js: `class Hero {
  constructor(name) {
    this.name = name;
  }
  introduce() {
    console.log("Hi");
  }
}
const hero = new Hero("Ada");`,
    });
    const heroClass = result.project.blocks.find((item) => item.type === "oop_class");
    expect(heroClass?.fields.name).toBe("Hero");
    expect(types(heroClass?.children ?? [])).toEqual([
      "oop_constructor",
      "oop_method",
    ]);
    expect(types(heroClass?.children[0].children ?? [])).toEqual([
      "oop_this_set",
    ]);
    expect(result.project.blocks.some((item) => item.type === "oop_new")).toBe(
      true
    );
  });

  it("round-trips compiled HTML, CSS and JS back to the same code", () => {
    const original = project([
      block("html_heading", { text: "My page" }),
      block("css_color", { color: "#ff0000" }),
      block("js_repeat", { times: "4" }, [
        block("js_console", { text: "Hello" }),
      ]),
      block("html_button", { text: "Go" }),
      block("js_event", { event: "click" }, [block("js_alert", { text: "Hi" })]),
      block("js_wait", { ms: "500" }, [block("js_console", { text: "Later" })]),
    ]);
    const first = compileProject(original);
    const parsed = parseCodeToProject({
      html: first.html.text,
      css: first.css.text,
      js: first.js.text,
      title: original.title,
    });
    const second = compileProject(parsed.project);

    expect(second.html.text).toBe(first.html.text);
    expect(second.css.text).toBe(first.css.text);
    expect(second.js.text).toBe(first.js.text);
  });

  it("ignores unknown code safely and reports what was skipped", () => {
    const result = parseCodeToProject({
      html: "<blink>Nope</blink><h1>Keep me</h1>",
      css: ".missing { color: red; }",
      js: 'fetch("/oops");\nconsole.log("still here");',
    });
    expect(result.project.blocks.some((item) => item.type === "html_heading")).toBe(
      true
    );
    expect(result.project.blocks.some((item) => item.type === "js_console")).toBe(
      true
    );
    expect(result.skipped).toBeGreaterThanOrEqual(2);
  });

  it("keeps an event block whose element disappeared", () => {
    const result = parseCodeToProject({
      html: "<h1>No button</h1>",
      js: 'document.querySelector("button").addEventListener("click", function () {\n  alert("Hi");\n});',
    });
    expect(result.project.blocks.some((item) => item.type === "js_event")).toBe(
      true
    );
    expect(result.warnings.join(" ")).toMatch(/lost its element/i);
  });
});
