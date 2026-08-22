"use client";

// Syntax highlighting for the Code View — dependency-free tokenizer.
// Not a parser: good enough for teaching-grade readability.

import type { ReactNode } from "react";

interface Tok {
  t: string;
  cls?: string; // css class from globals.css (tok-kw etc.)
}

const JS_KEYWORDS =
  /^(function|var|let|const|return|if|else|for|while|new|true|false|null|undefined|this|typeof|in|of|break|continue|try|catch|switch|case|default|use strict)$/;
const CSS_PROPS = /^[a-z-]+$/;

function tokenizeJS(code: string): Tok[] {
  const out: Tok[] = [];
  const re =
    /(\/\/[^\n]*)|(\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)(\s*\()?|([{}()[\];,.:=+\-*/<>!&|?]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m.index > last) out.push({ t: code.slice(last, m.index) });
    if (m[1] || m[2]) out.push({ t: m[0], cls: "tok-com" });
    else if (m[3]) out.push({ t: m[0], cls: "tok-str" });
    else if (m[4]) out.push({ t: m[0], cls: "tok-num" });
    else if (m[5]) {
      const name = m[5];
      out.push({
        t: name,
        cls: JS_KEYWORDS.test(name)
          ? "tok-kw"
          : m[6]
            ? "tok-fn"
            : undefined,
      });
      if (m[6]) out.push({ t: m[6], cls: "tok-punc" });
    } else if (m[7]) out.push({ t: m[0], cls: "tok-punc" });
    last = re.lastIndex;
  }
  if (last < code.length) out.push({ t: code.slice(last) });
  return out;
}

function tokenizeCSS(code: string): Tok[] {
  const out: Tok[] = [];
  const re =
    /(\/\*[\s\S]*?\*\/)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(#(?:[0-9a-fA-F]{3,8})\b)|(@[a-z-]+)|(#[A-Za-z][\w-]*)|(\.[a-zA-Z][\w-]*)|(\b[a-z-]+)(\s*:)|(-?\d+(?:\.\d+)?(?:px|%|s|deg|em|vh|vw|fr)?)|([{}():;,>~]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m.index > last) out.push({ t: code.slice(last, m.index) });
    if (m[1]) out.push({ t: m[0], cls: "tok-com" });
    else if (m[2]) out.push({ t: m[0], cls: "tok-str" });
    else if (m[3]) out.push({ t: m[0], cls: "tok-num" });
    else if (m[4]) out.push({ t: m[0], cls: "tok-kw" });
    else if (m[5] || m[6]) out.push({ t: m[0], cls: "tok-tag" });
    else if (m[7])
      out.push(
        CSS_PROPS.test(m[7]) ? { t: m[7], cls: "tok-prop" } : { t: m[7] },
        { t: m[8] ?? "", cls: "tok-punc" }
      );
    else if (m[9]) out.push({ t: m[0], cls: "tok-num" });
    else if (m[10]) out.push({ t: m[0], cls: "tok-punc" });
    last = re.lastIndex;
  }
  if (last < code.length) out.push({ t: code.slice(last) });
  return out;
}

function tokenizeHTML(code: string): Tok[] {
  const out: Tok[] = [];
  const re = /(<!--[\s\S]*?-->)|(<\/?[a-zA-Z][^>]*>)|([^<]+)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(code))) {
    if (m[1]) {
      out.push({ t: m[0], cls: "tok-com" });
    } else if (m[2]) {
      // split tag internals
      const tag = m[0];
      const inner = /(<\/?)([a-zA-Z][\w-]*)|([\w-]+)(=)(".*?"|'.*?'|[^\s>]+)?|(\/?>)/g;
      let l2 = 0;
      let m2: RegExpExecArray | null;
      while ((m2 = inner.exec(tag))) {
        if (m2.index > l2) out.push({ t: tag.slice(l2, m2.index), cls: "tok-tag" });
        if (m2[1]) {
          out.push({ t: m2[1], cls: "tok-punc" }, { t: m2[2], cls: "tok-tag" });
        } else if (m2[3]) {
          out.push({ t: m2[3], cls: "tok-attr" });
          if (m2[4]) out.push({ t: m2[4], cls: "tok-punc" }, { t: m2[5] ?? "", cls: "tok-str" });
        } else if (m2[6]) out.push({ t: m2[6], cls: "tok-punc" });
        l2 = inner.lastIndex;
      }
      if (l2 < tag.length) out.push({ t: tag.slice(l2), cls: "tok-tag" });
    } else if (m[3]) {
      out.push({ t: m[0] });
    }
    last = re.lastIndex;
  }
  if (last < code.length) out.push({ t: code.slice(last) });
  return out;
}

export function highlightCode(code: string, lang: "html" | "css" | "js"): Tok[] {
  try {
    return lang === "js" ? tokenizeJS(code) : lang === "css" ? tokenizeCSS(code) : tokenizeHTML(code);
  } catch {
    return [{ t: code }];
  }
}

/** Render highlighted tokens as lines of JSX (for line numbers). */
export function toLines(tokens: Tok[], search: string): ReactNode[][] {
  const lines: ReactNode[][] = [[]];
  let key = 0;
  for (const tok of tokens) {
    const pieces = tok.t.split("\n");
    pieces.forEach((piece, i) => {
      if (i > 0) lines.push([]);
      if (!piece) return;
      if (search.trim()) {
        // sub-split by search term (case-insensitive)
        const parts = piece.split(new RegExp(`(${search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
        parts.forEach((p) => {
          if (!p) return;
          const hit = p.toLowerCase() === search.toLowerCase();
          lines[lines.length - 1].push(
            hit ? (
              <mark key={`k${key++}`} className="bg-amber/40 text-snow rounded-sm">
                {p}
              </mark>
            ) : (
              <span key={`k${key++}`} className={tok.cls}>
                {p}
              </span>
            )
          );
        });
      } else {
        lines[lines.length - 1].push(
          <span key={`k${key++}`} className={tok.cls}>
            {piece}
          </span>
        );
      }
    });
  }
  return lines;
}
