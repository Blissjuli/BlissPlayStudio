// ─────────────────────────────────────────────────────────────
// Code Lab compiler.
//
// Blocks → real HTML / CSS / JS, with per-line ownership so a
// clicked block can highlight exactly the lines it produced.
// Every value is sanitised again here (defence in depth) and loop
// counts are clamped before a single line of code is emitted.
// ─────────────────────────────────────────────────────────────

import { getLabBlockDef, LAB_CATEGORY_META } from "./registry";
import {
  computeTargets,
  sanitizeProject,
  type BlockLocation,
} from "./project";
import type {
  LabBlock,
  LabBlockDef,
  LabCode,
  LabCompileResult,
  LabFieldDef,
  LabGenContext,
  LabLine,
  LabProject,
  LabTarget,
  LabWarning,
} from "./types";
import {
  escapeHtml,
  jsString,
  protectInline,
  safeCssColor,
  safeCssValue,
  safeImageSrc,
  safeNumber,
  safeText,
  stripControl,
} from "./safety";

const BASE_CSS = `*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; min-height: 100%; }
body {
  padding: 22px;
  background: #f7f8fc;
  color: #1e1e2e;
  font-family: "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
  line-height: 1.55;
}
h1, h2, p { margin: 0 0 12px; }
a { color: #2459c9; }
button, input, select, textarea { font: inherit; }
button {
  cursor: pointer;
  border: 0;
  border-radius: 10px;
  padding: 9px 16px;
  background: #4c97ff;
  color: #071426;
  font-weight: 700;
}
input, select, textarea {
  border: 1px solid #c9ced9;
  border-radius: 8px;
  padding: 8px 10px;
  background: #fff;
  color: #1e1e2e;
}
.lab-box { padding: 16px; border: 1px solid #d8dce6; border-radius: 12px; background: #fff; }
.lab-highlight { background: #ffe9a8; border-radius: 4px; padding: 0 3px; }
.lab-form { display: grid; gap: 10px; padding: 18px; border: 1px solid #d8dce6; border-radius: 14px; background: #fff; max-width: 420px; }
.lab-missing-photo { display: block; width: 180px; height: 110px; border: 2px dashed #b8bdc9; border-radius: 10px; background: #eceff3; }
ul, ol { padding-left: 24px; }
`;

function fieldRaw(block: LabBlock, field: LabFieldDef): string {
  return stripControl(block.fields[field.id] ?? field.default);
}

function makeContext(block: LabBlock, target?: LabTarget): LabGenContext {
  const def = getLabBlockDef(block.type);
  const fields = def?.fields ?? [];
  const byId = new Map(fields.map((field) => [field.id, field]));

  const field = (id: string): string => {
    const meta = byId.get(id);
    if (!meta) return "";
    const raw = fieldRaw(block, meta);
    switch (meta.kind) {
      case "number":
        return String(
          safeNumber(raw, Number(meta.default) || 0, meta.min ?? -999999, meta.max ?? 999999)
        );
      case "color":
        return safeCssColor(raw || meta.default);
      case "select":
        return meta.options?.some((option) => option.value === raw)
          ? raw
          : meta.default;
      case "file":
        return safeImageSrc(raw);
      case "longtext":
        return safeText(raw, meta.maxLength ?? 1400);
      default:
        return safeText(raw, meta.maxLength ?? 600);
    }
  };

  return {
    block,
    target,
    field,
    text: (id) => {
      const meta = byId.get(id);
      return safeText(fieldRaw(block, meta ?? {
        id,
        label: id,
        kind: "text",
        default: "",
      }), meta?.maxLength ?? 600);
    },
    number: (id, fallback, min, max) => safeNumber(field(id), fallback, min, max),
    esc: escapeHtml,
    js: jsString,
    css: (value) => safeCssValue(value),
  };
}

class LineBuilder {
  lines: LabLine[] = [];

  add(text: string, owners: string[] = [], indent = 0): void {
    const prefix = "  ".repeat(Math.max(0, indent));
    const safe = String(text ?? "");
    const parts = safe.split("\n");
    for (const part of parts) {
      this.lines.push({ text: prefix + part, owners: [...owners] });
    }
  }

  addMany(lines: string[], owners: string[], indent = 0): void {
    for (const line of lines) this.add(line, owners, indent);
  }

  code(): LabCode {
    return {
      lines: this.lines,
      text: this.lines.map((line) => line.text).join("\n"),
    };
  }
}

function tabForCategory(category: string): "html" | "css" | "js" {
  if (category === "html") return "html";
  if (category === "css") return "css";
  return "js";
}

interface CssItem {
  block: LabBlock;
  def: LabBlockDef;
  target: LabTarget;
}

interface CssGroup {
  target: LabTarget;
  items: CssItem[];
}

export function compileProject(input: LabProject): LabCompileResult {
  const project = sanitizeProject(input);
  const { targets, byId } = computeTargets(project);
  const warnings: LabWarning[] = [];

  const html = new LineBuilder();
  const css = new LineBuilder();
  const js = new LineBuilder();
  const cssGroups = new Map<string, CssGroup>();
  const cssGlobals: LabBlock[] = [];
  let lastTarget: LabTarget | null = null;

  const warn = (block: LabBlock, message: string) =>
    warnings.push({ blockId: block.id, message });

  const attach = (block: LabBlock, def: LabBlockDef) => {
    if (!lastTarget) {
      warn(block, `${LAB_CATEGORY_META[def.category].label} block needs an HTML block above it.`);
      return null;
    }
    let group = cssGroups.get(lastTarget.blockId);
    if (!group) {
      group = { target: lastTarget, items: [] };
      cssGroups.set(lastTarget.blockId, group);
    }
    group.items.push({ block, def, target: lastTarget });
    return lastTarget;
  };

  const emitCssDeclarations = (block: LabBlock, target: LabTarget, def: LabBlockDef, depth: number) => {
    const ctx = makeContext(block, target);
    const declarations = def.css?.(block, ctx) ?? [];
    css.addMany(declarations, [block.id], depth);
  };

  const emitCssWrapper = (item: CssItem, depth: number) => {
    const { block, def, target } = item;
    if (!def.cssWrapper) return;
    const ctx = makeContext(block, target);
    css.add(def.cssWrapper.head(block, ctx), [block.id], depth);
    const childDepth = def.targetRule ? depth + 2 : depth + 1;
    if (def.targetRule) {
      css.add(`${target.selector} {`, [block.id], depth + 1);
    }
    for (const child of block.children ?? []) {
      const childDef = getLabBlockDef(child.type);
      if (!childDef || childDef.category !== "css") continue;
      if (childDef.wrapper) continue;
      if (childDef.cssGlobal) {
        const lines = childDef.cssGlobal(child, makeContext(child, target));
        css.addMany(lines, [child.id], childDepth);
      } else {
        emitCssDeclarations(child, target, childDef, childDepth);
      }
    }
    if (def.targetRule) {
      css.add("}", [block.id], depth + 1);
    }
    const tail =
      typeof def.cssWrapper.tail === "function"
        ? def.cssWrapper.tail(block, ctx)
        : def.cssWrapper.tail;
    css.add(tail, [block.id], depth);
  };

  // ── one document-order pass ────────────────────────────────
  const emitJsList = (
    blocks: LabBlock[],
    target: LabTarget | undefined,
    depth: number,
    topLevel: boolean,
    inOop: boolean
  ) => {
    for (const block of blocks) {
      const def = getLabBlockDef(block.type);
      if (!def || def.category !== "js") {
        if (def?.category === "html" || def?.category === "css") {
          warn(block, "Only JavaScript blocks can live inside a JavaScript wrapper.");
        }
        continue;
      }

      if (def.wrapper === "js") {
        if (def.needsTarget && !target) {
          warn(block, "Add an HTML block above this event first.");
          continue;
        }
        const ctx = makeContext(block, target);
        if (!def.jsWrapper) continue;
        if (topLevel && target && !def.needsTarget && !inOop && def.track !== "oop") {
          js.add(`// on ${target.selector}`, [block.id], depth);
        }
        js.add(def.jsWrapper.head(block, ctx), [block.id], depth);
        const childTarget = inOop || def.track === "oop" ? undefined : target;
        emitJsList(block.children ?? [], childTarget, depth + 1, false, inOop || def.track === "oop");
        if (def.hasElse) {
          js.add("} else {", [block.id], depth);
          emitJsList(block.elseChildren ?? [], childTarget, depth + 1, false, inOop || def.track === "oop");
        }
        const tail =
          typeof def.jsWrapper.tail === "function"
            ? def.jsWrapper.tail(block, ctx)
            : def.jsWrapper.tail;
        js.add(tail, [block.id], depth);
        continue;
      }

      if (def.needsTarget && !target) {
        warn(block, "Add an HTML block above this JavaScript first.");
        continue;
      }
      if (topLevel && target && !def.needsTarget && !inOop && def.track !== "oop") {
        js.add(`// on ${target.selector}`, [block.id], depth);
      }
      const ctx = makeContext(block, target);
      const lines = def.js?.(block, ctx) ?? [];
      js.addMany(lines, [block.id], depth);
    }
  };

  const scan = (blocks: LabBlock[], depth: number) => {
    for (const block of blocks) {
      const def = getLabBlockDef(block.type);
      if (!def) continue;

      if (def.category === "html") {
        const target = byId[block.id];
        if (target) lastTarget = target;

        if (def.htmlWrapper) {
          html.add(def.htmlWrapper.open(block, makeContext(block, target)), [block.id], depth);
          scan(block.children ?? [], depth + 1);
          html.add(def.htmlWrapper.close, [block.id], depth);
          // A style or script after a wrapper belongs to the wrapper,
          // not to the last child that happened to be inside it.
          if (target) lastTarget = target;
        } else if (def.html) {
          const markup = def.html(block, makeContext(block, target));
          html.add(markup, [block.id], depth);
        }
        continue;
      }

      if (def.category === "css") {
        if (def.cssGlobal) {
          cssGlobals.push(block);
          continue;
        }
        if (def.needsTarget && !lastTarget) {
          warn(block, "Add an HTML block above this style first.");
          continue;
        }
        if (lastTarget) attach(block, def);
        continue;
      }

      // JavaScript and OOP blocks.
      emitJsList([block], lastTarget ?? undefined, 0, true, false);
    }
  };

  scan(project.blocks, 0);

  // ── CSS output: variables first, then rules in target order ─
  for (const block of cssGlobals) {
    const def = getLabBlockDef(block.type);
    if (!def?.cssGlobal) continue;
    css.addMany(def.cssGlobal(block, makeContext(block)), [block.id], 0);
  }

  for (const group of cssGroups.values()) {
    const items = group.items;
    let i = 0;
    while (i < items.length) {
      const item = items[i];
      if (item.def.cssWrapper) {
        emitCssWrapper(item, 0);
        i += 1;
        continue;
      }
      css.add(`${group.target.selector} {`, [], 0);
      while (i < items.length && !items[i].def.cssWrapper) {
        emitCssDeclarations(items[i].block, group.target, items[i].def, 1);
        i += 1;
      }
      css.add("}", [], 0);
    }
  }

  const htmlCode = html.code();
  const cssCode = css.code();
  const jsCode = js.code();

  const blockLines: LabCompileResult["blockLines"] = {};
  const addLineMap = (tab: "html" | "css" | "js", code: LabCode) => {
    code.lines.forEach((line, index) => {
      for (const owner of line.owners) {
        if (!blockLines[owner]) blockLines[owner] = { html: [], css: [], js: [] };
        blockLines[owner][tab].push(index + 1);
      }
    });
  };
  addLineMap("html", htmlCode);
  addLineMap("css", cssCode);
  addLineMap("js", jsCode);

  return {
    html: htmlCode,
    css: cssCode,
    js: jsCode,
    indexHtml: buildWebsiteDocument(htmlCode.text, cssCode.text, jsCode.text, project.title),
    blockLines,
    warnings,
    targets,
  };
}

/** Canvas label for the tab a block's code appears on. */
export function codeTabForType(type: string): "html" | "css" | "js" {
  const def = getLabBlockDef(type);
  if (!def) return "html";
  return tabForCategory(def.category);
}

export function buildWebsiteDocument(
  html: string,
  css: string,
  js: string,
  title = "My Code Lab page"
): string {
  const safeTitle = escapeHtml(title || "My Code Lab page");
  const safeCss = protectInline(css, "style");
  const safeJs = protectInline(js, "script");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${safeTitle}</title>
  <style>
${BASE_CSS}
${safeCss}
  </style>
</head>
<body>
${html}
${safeJs.trim() ? `  <script>\n${safeJs}\n  </script>` : ""}
</body>
</html>
`;
}

const WATCHDOG = `
(function () {
  var nativeTimeout = window.setTimeout.bind(window);
  var nativeInterval = window.setInterval.bind(window);
  var timers = 0;
  var intervals = 0;
  var started = Date.now();
  var CONSOLE_SOURCE = "bliss-lab-console";
  function formatValue(value) {
    try {
      if (typeof value === "string") return value;
      if (value instanceof Error) return value.name + ": " + value.message;
      if (typeof value === "undefined") return "undefined";
      if (typeof value === "function") return "[function " + (value.name || "anonymous") + "]";
      var json = JSON.stringify(value);
      if (typeof json === "string") return json;
    } catch (e) {}
    try { return String(value); } catch (e) { return "[unprintable value]"; }
  }
  function send(level, args) {
    try {
      var text = Array.prototype.slice.call(args, 0, 10).map(formatValue).join(" ");
      if (text.length > 2000) text = text.slice(0, 2000) + "…";
      parent.postMessage({
        source: CONSOLE_SOURCE,
        kind: "console",
        level: level,
        text: text,
        at: Date.now()
      }, "*");
    } catch (e) {}
  }
  var nativeConsole = {
    log: console.log.bind(console),
    info: console.info.bind(console),
    warn: console.warn.bind(console),
    error: console.error.bind(console)
  };
  ["log", "info", "warn", "error"].forEach(function (level) {
    console[level] = function () {
      var args = arguments;
      try { nativeConsole[level].apply(console, args); } catch (e) {}
      send(level, args);
      return undefined;
    };
  });
  function showProblem(message) {
    try {
      if (document.getElementById("__bliss_problem")) return;
      var box = document.createElement("div");
      box.id = "__bliss_problem";
      box.setAttribute("role", "alert");
      box.style.cssText = "margin:12px 0;padding:10px 14px;border-radius:10px;background:#fff4d6;color:#6a4700;font:600 13px system-ui;border:1px solid #e0b64a";
      box.textContent = "Friendly preview notice: " + message;
      document.body.appendChild(box);
    } catch (e) {}
  }
  function stop(message) {
    try {
      send("warn", [message]);
      document.documentElement.innerHTML =
        '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f8fc;color:#1e1e2e;font:600 15px system-ui;padding:24px;text-align:center">' +
        '<div><div style="font-size:32px;margin-bottom:8px">🛑</div>' + String(message).replace(/[<>]/g, "") + '</div></body>';
    } catch (e) {}
  }
  window.__blissStop = stop;
  window.setTimeout = function (fn, ms) {
    timers += 1;
    if (timers > 250) { showProblem("Too many timers were started, so the last one was skipped."); return 0; }
    var delay = Math.max(0, Math.min(Number(ms) || 0, 60000));
    return nativeTimeout(function () {
      timers -= 1;
      if (typeof fn === "function") { try { fn(); } catch (error) { showProblem(error && error.message ? error.message : "Something went wrong."); } }
    }, delay);
  };
  window.setInterval = function (fn, ms) {
    intervals += 1;
    if (intervals > 40) { showProblem("Too many repeating timers were started, so the last one was skipped."); return 0; }
    var delay = Math.max(100, Math.min(Number(ms) || 100, 60000));
    return nativeInterval(function () {
      if (typeof fn === "function") { try { fn(); } catch (error) { showProblem(error && error.message ? error.message : "Something went wrong."); } }
    }, delay);
  };
  window.addEventListener("error", function (event) {
    send("error", [event && event.message ? event.message : "A small JavaScript error happened."]);
    showProblem(event && event.message ? event.message : "A small JavaScript error happened.");
  });
  window.addEventListener("unhandledrejection", function (event) {
    var reason = event && event.reason ? event.reason : "A promise failed.";
    send("error", [reason]);
    showProblem(reason && reason.message ? reason.message : "A promise failed in the preview.");
  });
  nativeInterval(function () {
    if (Date.now() - started > 12000) stop("Preview stopped after 12 seconds so the page stayed fast. Press Restart to try again.");
  }, 1000);
})();
`;

/**
 * Sandboxed preview document. `sandbox="allow-scripts allow-modals"`
 * (set on the iframe) gives an opaque origin, so previews can never
 * read the app's cookies/storage or navigate the parent.
 */
export function buildPreviewDocument(html: string, css: string, js: string): string {
  const csp = [
    "default-src 'none'",
    "img-src data: blob:",
    "style-src 'unsafe-inline'",
    "script-src 'unsafe-inline'",
    "font-src data:",
    "media-src data:",
    "connect-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
  ].join("; ");
  const safeCss = protectInline(css, "style");
  const safeJs = protectInline(js, "script");
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <style>
${BASE_CSS}
${safeCss}
  </style>
</head>
<body>
${html}
<script>${WATCHDOG}</script>
${safeJs.trim() ? `<script>\n${safeJs}\n</script>` : ""}
</body>
</html>`;
}

/** Lightweight payload for the iframe stop button. */
export function buildStoppedDocument(message = "Preview stopped. Press Restart to run it again."): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;min-height:100vh}
  body{display:grid;place-items:center;background:#f7f8fc;color:#1e1e2e;font:600 15px system-ui;padding:24px;text-align:center}
  .icon{font-size:36px;margin-bottom:10px}
  </style></head><body><div><div class="icon">🛑</div>${escapeHtml(message)}</div></body></html>`;
}

/** Small helper used by the canvas to show which tab a block writes to. */
export function blockCategoryLabel(type: string): string {
  const def = getLabBlockDef(type);
  return def ? LAB_CATEGORY_META[def.category].label : "Block";
}

// Keep types exported for consumers that build custom panels.
export type { BlockLocation };
