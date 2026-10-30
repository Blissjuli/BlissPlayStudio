// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildCode, escapeHtml, safeCssValue, safeUrl } from "@/lib/webbuilder/code";
import {
  MAX_PROJECT_FILE_BYTES,
  WEBSITE_FILE_FORMAT,
  ProjectFileError,
  readProjectFile,
  stashProjectNotice,
  takeProjectNotice,
  writeProjectFile,
} from "@/lib/webbuilder/projectFile";
import { WEB_TEMPLATES, emptyWebDoc, getWebTemplate } from "@/lib/webbuilder/templates";
import { HtmlParseError, htmlToBlocks } from "@/lib/webbuilder/parseHtml";
import {
  cloneWithNewIds,
  findNode,
  insertIntoTree,
  moveInTree,
  removeFromTree,
  walk,
  type WebDoc,
  type WebNode,
} from "@/lib/webbuilder/types";
import {
  createWebDoc,
  deleteWebDoc,
  importWebDoc,
  listWebDocs,
  loadWebDoc,
  saveWebDoc,
} from "@/lib/webbuilder/store";

let counter = 0;
function node(id: string, text = "Text"): WebNode {
  return { id, type: "paragraph", text, style: {}, children: [] };
}

function section(id: string, children: WebNode[] = []): WebNode {
  return { id, type: "section", style: {}, children };
}

function doc(nodes: WebNode[]): WebDoc {
  return {
    version: 1,
    id: "web_test",
    name: "Test page",
    ownerId: "local",
    status: "draft",
    createdAt: 0,
    updatedAt: 0,
    nodes,
  };
}

describe("website builder templates", () => {
  it("builds every template with unique ids and real content", () => {
    for (const template of WEB_TEMPLATES) {
      const built = template.build();
      expect(built.nodes.length).toBeGreaterThan(0);
      expect(built.name).toBe(template.name);

      const ids = new Set<string>();
      let total = 0;
      walk(built.nodes, (item) => {
        total += 1;
        expect(ids.has(item.id)).toBe(false);
        ids.add(item.id);
      });
      expect(total).toBeGreaterThan(1);
      expect(buildCode(built).full).toContain("<!doctype html>");
    }
  });

  it("only creates an empty page when explicitly asked", () => {
    const empty = emptyWebDoc();
    expect(empty.nodes.length).toBeGreaterThan(0);
    expect(getWebTemplate("missing-template")).toBeUndefined();
  });
});

describe("website builder codegen", () => {
  it("escapes text and attributes", () => {
    expect(escapeHtml('<script>alert("x")&</script>')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&amp;&lt;/script&gt;"
    );

    const built = buildCode(
      doc([
        section("s1", [
          { id: "h1", type: "heading", text: "<b>Hi</b>", level: 1, style: {}, children: [] },
          { id: "img", type: "image", src: "https://example.com/a.png", alt: '"quoted"', style: {}, children: [] },
        ]),
      ])
    );

    expect(built.html).toContain("&lt;b&gt;Hi&lt;/b&gt;");
    expect(built.html).toContain('alt="&quot;quoted&quot;"');
    expect(built.html).not.toContain("<b>Hi</b>");
  });

  it("removes unsafe links and keeps safe ones", () => {
    expect(safeUrl("javascript:alert(1)")).toBe("");
    expect(safeUrl("data:text/html,<script>")).toBe("");
    expect(safeUrl("https://example.com")).toBe("https://example.com");
    expect(safeUrl("mailto:hi@example.com")).toBe("mailto:hi@example.com");
    expect(safeUrl("#work")).toBe("#work");

    const built = buildCode(
      doc([
        {
          id: "a1",
          type: "link",
          text: "Bad",
          href: "javascript:alert(1)",
          style: {},
          children: [],
        },
      ])
    );
    expect(built.html).toContain('href="#"');
  });

  it("rejects CSS that could break out of the style block", () => {
    expect(safeCssValue("red")).toBe("red");
    expect(safeCssValue("linear-gradient(90deg, #6246f5, #ffac45)")).toContain("linear-gradient");
    expect(safeCssValue("red;}</style><script>alert(1)</script>")).toBe("");
    expect(safeCssValue("url(https://evil.example/x.png)")).toBe("");
    expect(safeCssValue("expression(alert(1))")).toBe("");
    expect(safeCssValue("<script>")).toBe("");

    const built = buildCode(
      doc([
        {
          id: "x",
          type: "section",
          style: { background: "red;}</style><script>alert(1)</script>", width: "url(x)" },
          children: [],
        },
      ])
    );
    expect(built.full).not.toContain("</style><script>");
    expect(built.css).not.toContain("url(x)");
  });

  it("writes CSS and form JavaScript only when needed", () => {    const plain = buildCode(
      doc([{ id: "h", type: "heading", text: "Hello", level: 1, style: { color: "#ffffff" }, children: [] }])
    );
    expect(plain.css).toContain("color:#ffffff");
    expect(plain.js).toContain("does not need JavaScript");

    const withForm = buildCode(
      doc([
        {
          id: "f",
          type: "form",
          style: { gap: 12 },
          children: [
            { id: "i", type: "input", placeholder: "Email", inputType: "email", style: {}, children: [] },
          ],
        },
      ])
    );
    expect(withForm.html).toContain("<form");
    expect(withForm.js).toContain("addEventListener");
    expect(withForm.full).toContain("<title>Test page</title>");
  });
});

describe("website builder tree helpers", () => {
  it("inserts, patches, moves and removes nodes", () => {
    let nodes: WebNode[] = [section("s1", [node("a"), node("b")]), section("s2")];

    nodes = insertIntoTree(nodes, node("c"), "s1");
    expect(findNode(nodes, "s1")?.children.map((item) => item.id)).toEqual(["a", "b", "c"]);

    nodes = moveInTree(nodes, "c", -1);
    expect(findNode(nodes, "s1")?.children.map((item) => item.id)).toEqual(["a", "c", "b"]);

    nodes = moveInTree(nodes, "a", 1);
    expect(findNode(nodes, "s1")?.children.map((item) => item.id)).toEqual(["c", "a", "b"]);

    nodes = removeFromTree(nodes, "a");
    expect(findNode(nodes, "a")).toBeNull();
    expect(findNode(nodes, "s1")?.children.map((item) => item.id)).toEqual(["c", "b"]);
  });

  it("clones a subtree with fresh ids", () => {
    const source = section("s1", [node("a"), node("b")]);
    const copy = cloneWithNewIds(source, () => `copy${(counter += 1)}`);

    expect(copy.id).not.toBe(source.id);
    expect(copy.children.length).toBe(2);
    const ids = new Set<string>();
    walk([copy], (item) => ids.add(item.id));
    expect(ids.size).toBe(3);
    expect(ids.has("s1")).toBe(false);
  });
});

describe("website builder storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("saves, lists and deletes documents", () => {
    const created = createWebDoc("portfolio");
    expect(created.name).toBe("Portfolio");

    const loaded = loadWebDoc(created.id);
    expect(loaded?.name).toBe("Portfolio");

    const listed = listWebDocs();
    expect(listed.some((item) => item.id === created.id)).toBe(true);

    deleteWebDoc(created.id);
    expect(loadWebDoc(created.id)).toBeNull();
    expect(listWebDocs().some((item) => item.id === created.id)).toBe(false);
  });

  it("round-trips renamed documents", () => {
    const docToSave = emptyWebDoc("Round trip");
    expect(saveWebDoc(docToSave)).toBe(true);
    expect(loadWebDoc(docToSave.id)?.name).toBe("Round trip");
  });

  it("imports a project file without overwriting an existing page", () => {
    const original = createWebDoc("portfolio");
    const { doc: imported, stored } = importWebDoc({ ...original, name: "Portfolio" });

    expect(stored).toBe(true);
    expect(imported.id).not.toBe(original.id);
    expect(imported.name).toBe("Portfolio (imported)");
    expect(loadWebDoc(original.id)?.name).toBe("Portfolio");
    expect(loadWebDoc(imported.id)?.name).toBe("Portfolio (imported)");
  });

  it("reports a failed save instead of pretending the import worked", () => {
    const original = emptyWebDoc("No room");
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    });
    try {
      const result = importWebDoc(original);
      expect(result.stored).toBe(false);
      expect(result.doc.id).toBe(original.id);
    } finally {
      spy.mockRestore();
    }
  });
});

describe("website builder project files", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  it("round-trips a saved page code-for-code", () => {
    for (const template of WEB_TEMPLATES) {
      const original = template.build();
      const text = writeProjectFile(original, new Date("2026-01-02T03:04:05Z"));
      const parsed = JSON.parse(text) as { format: string; doc: WebDoc };
      expect(parsed.format).toBe(WEBSITE_FILE_FORMAT);
      expect(text).toContain('"exportedAt": "2026-01-02T03:04:05.000Z"');

      const restored = readProjectFile(text);
      expect(restored.name).toBe(original.name);
      expect(restored.id).toBe(original.id);
      expect(buildCode(restored).full).toBe(buildCode(original).full);
    }
  });

  it("rejects files that are not page projects", () => {
    expect(() => readProjectFile("")).toThrow(ProjectFileError);
    expect(() => readProjectFile("not json")).toThrow(ProjectFileError);
    expect(() => readProjectFile("[]")).toThrow(ProjectFileError);
    expect(() => readProjectFile(JSON.stringify({ format: WEBSITE_FILE_FORMAT, version: 9, doc: {} }))).toThrow(
      /newer version/
    );
    expect(() => readProjectFile(JSON.stringify({ version: 1 }))).toThrow(/no page blocks/);
  });

  it("rejects unknown block types instead of silently dropping them", () => {
    const text = JSON.stringify({
      format: WEBSITE_FILE_FORMAT,
      version: 1,
      doc: {
        version: 1,
        id: "web_x",
        name: "Bad",
        createdAt: 1,
        updatedAt: 1,
        nodes: [{ id: "a", type: "script", style: {}, children: [] }],
      },
    });
    expect(() => readProjectFile(text)).toThrow(/block type/);
  });

  it("rejects pages that exceed the block limit", () => {
    const nodes = Array.from({ length: 201 }, (_, index) => ({
      id: `n${index}`,
      type: "paragraph",
      text: "Hi",
      style: {},
      children: [],
    }));
    const text = JSON.stringify({
      format: WEBSITE_FILE_FORMAT,
      version: 1,
      doc: { version: 1, id: "web_big", name: "Big", nodes },
    });
    expect(() => readProjectFile(text)).toThrow(/limit/);
  });

  it("strips unsafe styles, links and images from a hand-edited file", () => {
    const text = JSON.stringify({
      format: WEBSITE_FILE_FORMAT,
      version: 1,
      doc: {
        version: 1,
        id: "web_dirty",
        name: "<b>My page</b>",
        nodes: [
          {
            id: "s",
            type: "section",
            style: { background: "red;}</style><script>alert(1)</script>", width: "url(x)" },
            children: [
              {
                id: "a",
                type: "link",
                text: "Bad",
                href: "javascript:alert(1)",
                style: {},
                children: [],
              },
              {
                id: "img",
                type: "image",
                src: "javascript:alert(1)",
                alt: "x",
                style: {},
                children: [],
              },
            ],
          },
        ],
      },
    });

    const restored = readProjectFile(text);
    const sectionNode = restored.nodes[0];
    expect(sectionNode.style.background).toBeUndefined();
    expect(sectionNode.style.width).toBeUndefined();
    expect(sectionNode.children[0].href).toBeUndefined();
    expect(sectionNode.children[1].src).toBeUndefined();

    const built = buildCode(restored).full;
    expect(built).not.toContain("</style><script>");
    expect(built).not.toContain("javascript:");
  });

  it("repairs invalid and duplicate block ids", () => {
    const text = JSON.stringify({
      format: WEBSITE_FILE_FORMAT,
      version: 1,
      doc: {
        version: 1,
        id: "not a valid id!",
        name: "Ids",
        nodes: [
          { id: "same", type: "paragraph", text: "One", style: {}, children: [] },
          { id: "same", type: "paragraph", text: "Two", style: {}, children: [] },
          { id: "spaces here", type: "paragraph", text: "Three", style: {}, children: [] },
        ],
      },
    });

    const restored = readProjectFile(text);
    expect(restored.id).toMatch(/^web_/);
    const ids = restored.nodes.map((item) => item.id);
    expect(new Set(ids).size).toBe(3);
    expect(ids[0]).toBe("same");
    expect(ids[1]).not.toBe("same");
  });

  it("keeps the file-size guard small enough for a normal page", () => {
    expect(MAX_PROJECT_FILE_BYTES).toBeGreaterThan(100_000);
  });

  it("hands a one-shot notice to the page that opened the file", () => {
    expect(takeProjectNotice("web_a")).toBeNull();
    stashProjectNotice("web_a", "Opened “Portfolio”.");
    expect(takeProjectNotice("web_a")).toBe("Opened “Portfolio”.");
    // The message is consumed, so a later reload does not repeat it.
    expect(takeProjectNotice("web_a")).toBeNull();
  });

  it("never shows a notice on a different page", () => {
    stashProjectNotice("web_a", "Opened “Portfolio”.");
    expect(takeProjectNotice("web_b")).toBeNull();
    // The mismatch is dropped rather than saved for later.
    expect(takeProjectNotice("web_a")).toBeNull();
  });

  it("replaces an older notice instead of queueing stale messages", () => {
    stashProjectNotice("web_a", "First");
    stashProjectNotice("web_a", "Second");
    expect(takeProjectNotice("web_a")).toBe("Second");
  });
});

describe("HTML to blocks conversion", () => {
  it("converts common structural, text and media elements", () => {
    const { nodes } = htmlToBlocks(
      '<h1>Hello</h1><p>A paragraph.</p><a href="https://example.com">Read more</a><img src="https://example.com/a.png" alt="A cat" />'
    );
    expect(nodes).toHaveLength(4);
    expect(nodes[0]).toMatchObject({ type: "heading", text: "Hello", level: 1 });
    expect(nodes[1]).toMatchObject({ type: "paragraph", text: "A paragraph." });
    expect(nodes[2]).toMatchObject({
      type: "link",
      text: "Read more",
      href: "https://example.com",
    });
    expect(nodes[3]).toMatchObject({ type: "image", alt: "A cat" });
  });

  it("keeps real labels connected to their inputs", () => {
    const { nodes } = htmlToBlocks(
      '<form><label for="email">Email address</label><input id="email" type="email" name="email" autocomplete="email" required /></form>'
    );
    const form = nodes[0];
    expect(form.type).toBe("form");
    const [label, input] = form.children;
    expect(label.type).toBe("label");
    expect(label.htmlFor).toBe(input.id);
    expect(input).toMatchObject({
      type: "input",
      inputType: "email",
      name: "email",
      autocomplete: "email",
      required: true,
    });
  });

  it("refuses event-handler attributes instead of dropping them", () => {
    expect(() => htmlToBlocks('<button onclick="steal()">Go</button>')).toThrow(
      HtmlParseError
    );
  });

  it("refuses unsafe addresses and unsupported elements", () => {
    expect(() => htmlToBlocks('<a href="javascript:alert(1)">Bad</a>')).toThrow(
      HtmlParseError
    );
    expect(() => htmlToBlocks("<video src=\"https://example.com/a.mp4\"></video>")).toThrow(
      HtmlParseError
    );
  });

  it("rejects empty input with a readable message", () => {
    expect(() => htmlToBlocks("   ")).toThrow(HtmlParseError);
  });
});

describe("labels and textareas in generated code", () => {
  it("writes a for/id pair and input metadata", () => {
    const input: WebNode = {
      id: "email",
      type: "input",
      inputType: "email",
      placeholder: "you@example.com",
      name: "email",
      autocomplete: "email",
      required: true,
      style: {},
      children: [],
    };
    const label: WebNode = {
      id: "email-label",
      type: "label",
      text: "Email address",
      htmlFor: "email",
      style: {},
      children: [],
    };
    const built = buildCode(doc([{ id: "form", type: "form", style: { gap: 8 }, children: [label, input] }]));
    expect(built.html).toContain('for="wb-field-email"');
    expect(built.html).toContain('id="wb-field-email"');
    expect(built.html).toContain('name="email"');
    expect(built.html).toContain('autocomplete="email"');
    expect(built.html).toContain("required");
    expect(built.html).not.toContain('aria-label="email"');
  });

  it("writes a labelled textarea with a safe row count", () => {
    const built = buildCode(
      doc([
        {
          id: "f",
          type: "form",
          style: {},
          children: [
            { id: "message", type: "textarea", placeholder: "How can I help?", name: "message", rows: 99, required: true, style: {}, children: [] },
          ],
        },
      ])
    );
    expect(built.html).toContain("<textarea");
    expect(built.html).toContain('rows="12"');
    expect(built.html).toContain('aria-label="message"');
  });
});
