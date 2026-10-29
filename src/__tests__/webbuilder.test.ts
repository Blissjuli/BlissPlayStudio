// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { buildCode, escapeHtml, safeCssValue, safeUrl } from "@/lib/webbuilder/code";
import { WEB_TEMPLATES, emptyWebDoc, getWebTemplate } from "@/lib/webbuilder/templates";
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
});
