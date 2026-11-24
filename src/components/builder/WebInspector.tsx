"use client";

// Right-hand inspector: edit content and style, read the generated
// code for the page, or learn what the selected block actually is.

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { buildCode } from "@/lib/webbuilder/code";
import { blockAtLine, mapHtmlRanges, rangeForBlock } from "@/lib/webbuilder/codeMap";
import { coachTips, explainNode } from "@/lib/webbuilder/coach";
import { HtmlParseError, htmlToBlocks } from "@/lib/webbuilder/parseHtml";
import { useWebBuilder, type InspectorTab } from "@/lib/webbuilder/store";
import { THEME_PRESETS, themeFor } from "@/lib/webbuilder/theme";
import {
  countNodes,
  findParent,
  isContainer,
  pathToNode,
  type NodeStyle,
  type WebNode,
  type WebTheme,
} from "@/lib/webbuilder/types";
import { speak, speechAvailable } from "@/lib/a11y";
import { nodeLabel } from "./styles";

type CodeTab = "html" | "css" | "js";

const SUGGESTED_COLOURS = [
  "#080710",
  "#100d1e",
  "#19152d",
  "#30264f",
  "#6246f5",
  "#7658ff",
  "#ffac45",
  "#65a5ff",
  "#34d399",
  "#f7f5ff",
  "#a6a0c3",
  "transparent",
];

function Row({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="wb-field">
      <span className="wb-field-label">{label}</span>
      {children}
      {hint && <span className="wb-field-hint">{hint}</span>}
    </label>
  );
}

function NumberInput({
  value,
  onChange,
  min,
  max,
  suffix,
  placeholder,
}: {
  value: number | undefined;
  onChange: (value: number | undefined) => void;
  min?: number;
  max?: number;
  suffix?: string;
  placeholder?: string;
}) {
  return (
    <span className="wb-number">
      <input
        className="input"
        type="number"
        value={value ?? ""}
        min={min}
        max={max}
        placeholder={placeholder}
        onChange={(event) => {
          const raw = event.target.value;
          if (raw === "") {
            onChange(undefined);
            return;
          }
          const next = Number(raw);
          onChange(Number.isFinite(next) ? next : undefined);
        }}
      />
      {suffix && <span className="wb-suffix">{suffix}</span>}
    </span>
  );
}

function ColourInput({
  value,
  onChange,
  withSwatch = true,
}: {
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  withSwatch?: boolean;
}) {
  const isHex = /^#[0-9a-f]{6}$/i.test(value ?? "");
  return (
    <span className="wb-colour">
      {withSwatch && (
        <input
          type="color"
          className="wb-swatch"
          aria-label="Pick a colour"
          value={isHex ? (value as string) : "#6246f5"}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
      <input
        className="input"
        type="text"
        placeholder="#6246f5"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value.trim() || undefined)}
        list="wb-colour-suggestions"
      />
    </span>
  );
}

function Outline({
  nodes,
  depth = 0,
  selectedId,
  onSelect,
}: {
  nodes: WebNode[];
  depth?: number;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const hoveredId = useWebBuilder((state) => state.hoveredId);
  const hover = useWebBuilder((state) => state.hover);
  return (
    <ul className="wb-outline">
      {nodes.map((node) => (
        <li key={node.id}>
          <button
            type="button"
            className={`wb-outline-item${node.id === selectedId ? " is-active" : ""}${
              node.id === hoveredId ? " is-hovered" : ""
            }`}
            style={{ paddingLeft: 8 + depth * 14 }}
            onClick={() => onSelect(node.id)}
            onMouseEnter={() => hover(node.id)}
            onMouseLeave={() => hover(null)}
            onFocus={() => hover(node.id)}
            onBlur={() => hover(null)}
          >
            <span className="wb-outline-type">{nodeLabel(node.type)}</span>
            <span className="wb-outline-text">
              {node.text ||
                node.placeholder ||
                (node.type === "image" ? node.alt || "Picture" : "")}
            </span>
          </button>
          {node.children.length > 0 && (
            <Outline
              nodes={node.children}
              depth={depth + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

function CodeViewer({ html }: { html: string }) {
  const selectedId = useWebBuilder((state) => state.selectedId);
  const hover = useWebBuilder((state) => state.hover);
  const select = useWebBuilder((state) => state.select);
  const ranges = useMemo(() => mapHtmlRanges(html), [html]);
  const selectedRange = rangeForBlock(ranges, selectedId);
  const preRef = useRef<HTMLPreElement>(null);

  useEffect(() => {
    if (!selectedRange) return;
    const line = preRef.current?.querySelector<HTMLElement>(`[data-line="${selectedRange.start}"]`);
    line?.scrollIntoView({ block: "nearest" });
  }, [selectedRange]);

  return (
    <pre className="codeblock wb-codeblock" ref={preRef} onMouseLeave={() => hover(null)}>
      <code>
        {html.split("\n").map((line, index) => {
          const owner = blockAtLine(ranges, index);
          const selected =
            !!selectedRange && index >= selectedRange.start && index <= selectedRange.end;
          return (
            <span
              key={index}
              data-line={index}
              data-owner={owner ?? undefined}
              className={`wb-code-line${selected ? " is-selected" : ""}${
                owner ? " is-linked" : ""
              }`}
              onMouseEnter={() => hover(owner)}
              onClick={() => {
                if (owner) select(owner);
              }}
            >
              {line || " "}
              {"\n"}
            </span>
          );
        })}
      </code>
    </pre>
  );
}

function ThemePanel() {
  const doc = useWebBuilder((state) => state.doc);
  const setTheme = useWebBuilder((state) => state.setTheme);
  if (!doc) return null;
  const theme = themeFor(doc);
  const update = (patch: Partial<WebTheme>) => setTheme({ ...theme, ...patch });

  const fields: { key: keyof WebTheme; label: string }[] = [
    { key: "background", label: "Page background" },
    { key: "surface", label: "Cards" },
    { key: "text", label: "Main text" },
    { key: "muted", label: "Muted text" },
    { key: "primary", label: "Primary action" },
    { key: "accent", label: "Accent and links" },
    { key: "border", label: "Borders" },
  ];

  return (
    <div className="wb-theme" data-testid="theme-panel">
      <p className="wb-hint">
        Pick a palette once and every block that uses theme colours updates together. Good design
        is consistent.
      </p>
      <div className="wb-theme-presets">
        {THEME_PRESETS.map((preset) => {
          const active = preset.theme.background === theme.background && preset.theme.primary === theme.primary;
          return (
            <button
              key={preset.id}
              type="button"
              className={`wb-theme-preset${active ? " is-active" : ""}`}
              aria-pressed={active}
              onClick={() => setTheme({ ...preset.theme })}
              data-testid={`theme-${preset.id}`}
            >
              <span className="wb-theme-dots" aria-hidden="true">
                <span style={{ background: preset.theme.background }} />
                <span style={{ background: preset.theme.surface }} />
                <span style={{ background: preset.theme.primary }} />
                <span style={{ background: preset.theme.accent }} />
              </span>
              {preset.name}
            </button>
          );
        })}
      </div>

      <div className="wb-theme-fields">
        {fields.map((field) => (
          <label key={field.key} className="wb-theme-field">
            <span>{field.label}</span>
            <span className="wb-colour">
              <input
                type="color"
                className="wb-swatch"
                aria-label={field.label}
                value={/^#[0-9a-f]{6}$/i.test(String(theme[field.key])) ? String(theme[field.key]) : "#000000"}
                onChange={(event) => update({ [field.key]: event.target.value } as Partial<WebTheme>)}
              />
              <code>{String(theme[field.key])}</code>
            </span>
          </label>
        ))}
      </div>

      <div className="wb-two">
        <Row label="Font style">
          <select
            className="input"
            value={theme.font}
            onChange={(event) => update({ font: event.target.value as WebTheme["font"] })}
          >
            <option value="sans">Clean sans-serif</option>
            <option value="serif">Warm serif</option>
            <option value="mono">Coding monospace</option>
          </select>
        </Row>
        <Row label="Corner style">
          <NumberInput
            value={theme.radius}
            min={0}
            max={40}
            suffix="px"
            onChange={(radius) => update({ radius: radius ?? 0 })}
          />
        </Row>
      </div>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setTheme({ ...THEME_PRESETS[0].theme })}>
        Reset theme
      </button>
    </div>
  );
}

function CoachPanel({ onShowCode }: { onShowCode: () => void }) {
  const doc = useWebBuilder((state) => state.doc);
  const selectedId = useWebBuilder((state) => state.selectedId);
  const select = useWebBuilder((state) => state.select);
  const insert = useWebBuilder((state) => state.insert);
  const setDoctorOpen = useWebBuilder((state) => state.setDoctorOpen);
  const [aiState, setAiState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [aiText, setAiText] = useState("");
  const [note, setNote] = useState("");

  const selected = useMemo(
    () => (doc && selectedId ? pathToNode(doc.nodes, selectedId).at(-1) ?? null : null),
    [doc, selectedId]
  );
  const tips = useMemo(() => (doc ? coachTips(doc) : []), [doc]);
  const explanation = selected ? explainNode(selected) : null;

  const localAI =
    typeof window !== "undefined" &&
    ("LanguageModel" in window || "ai" in window);

  const askAI = async () => {
    if (!explanation) return;
    setAiState("loading");
    setAiText("");
    try {
      const factory = (window as unknown as {
        LanguageModel?: { create: (options?: Record<string, unknown>) => Promise<{ prompt: (text: string) => Promise<string> }> };
      }).LanguageModel;
      if (!factory) throw new Error("No on-device model");
      const session = await factory.create({ temperature: 0.4, topK: 3 });
      const text = await session.prompt(
        `Explain to a 10-year-old, in two short sentences, this HTML block: ${explanation.title}. ${explanation.body}`
      );
      setAiText(text);
      setAiState("ready");
    } catch {
      setAiState("error");
      setAiText("This browser does not offer an on-device model. Bliss Coach still works — no internet needed.");
    }
  };

  if (!doc) return null;

  return (
    <div className="wb-coach" data-testid="bliss-coach">
      {selected && explanation ? (
        <section className="wb-section">
          <div className="wb-coach-head">
            <div>
              <p className="label">Bliss Coach</p>
              <h3 className="wb-coach-title">{explanation.title}</h3>
            </div>
            <span className="wb-coach-badge">On this device</span>
          </div>
          <p className="wb-coach-body">{explanation.body}</p>
          <pre className="codeblock wb-snippet">
            <code>{explanation.code}</code>
          </pre>
          <div className="wb-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={onShowCode}>
              Show me the code
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                const read = speak(`${explanation.title}. ${explanation.body}`);
                if (!read) setNote("This browser has no speech engine.");
              }}
              disabled={!speechAvailable()}
            >
              🔊 Read aloud
            </button>
          </div>
          {localAI && (
            <div className="wb-coach-ai">
              <p className="wb-field-hint">
                Optional: this browser exposes an on-device model. It runs locally and is never
                required.
              </p>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => void askAI()} disabled={aiState === "loading"}>
                {aiState === "loading" ? "Thinking on device…" : "Try a richer explanation"}
              </button>
              {aiText && <p className="wb-coach-ai-text">{aiText}</p>}
              {aiState === "error" && <p className="wb-field-hint">{aiText}</p>}
            </div>
          )}
        </section>
      ) : (
        <section className="wb-section">
          <div className="wb-coach-head">
            <div>
              <p className="label">Bliss Coach</p>
              <h3 className="wb-coach-title">What should I do next?</h3>
            </div>
            <span className="wb-coach-badge">On this device</span>
          </div>
          <p className="wb-coach-body">
            Select a block to hear what it does in real HTML, or pick one of the next steps below.
          </p>
        </section>
      )}

      <section className="wb-section">
        <h3 className="wb-section-title">Next best steps</h3>
        <ul className="wb-coach-tips">
          {tips.map((tip) => (
            <li key={tip.id}>
              <div>
                <strong>{tip.title}</strong>
                <p>{tip.body}</p>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => {
                  if (tip.action === "select" && tip.nodeId) select(tip.nodeId);
                  else if (tip.action === "insert" && tip.insertType) insert(tip.insertType);
                  else setDoctorOpen(true);
                }}
              >
                {tip.action === "doctor" ? "Open Doctor" : tip.action === "insert" ? "Add block" : "Show block"}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDoctorOpen(true)}>
        Run Page Doctor
      </button>
      {note && <p className="wb-field-hint">{note}</p>}
    </div>
  );
}

const TAB_LABEL: Record<InspectorTab, string> = {
  style: "Style",
  theme: "Theme",
  code: "Code",
  coach: "Coach",
};

export default function WebInspector() {
  const doc = useWebBuilder((state) => state.doc);
  const selectedId = useWebBuilder((state) => state.selectedId);
  const select = useWebBuilder((state) => state.select);
  const update = useWebBuilder((state) => state.update);
  const updateStyle = useWebBuilder((state) => state.updateStyle);
  const remove = useWebBuilder((state) => state.remove);
  const duplicate = useWebBuilder((state) => state.duplicate);
  const move = useWebBuilder((state) => state.move);
  const replaceNodes = useWebBuilder((state) => state.replaceNodes);
  const tab = useWebBuilder((state) => state.inspectorTab);
  const setTab = useWebBuilder((state) => state.setInspectorTab);

  const [codeTab, setCodeTab] = useState<CodeTab>("html");
  const [copied, setCopied] = useState(false);
  const [htmlDraft, setHtmlDraft] = useState("");
  const [htmlError, setHtmlError] = useState<string | null>(null);
  const [htmlWarnings, setHtmlWarnings] = useState<string[]>([]);
  const [htmlApplied, setHtmlApplied] = useState<string | null>(null);

  const selected = useMemo(
    () => (doc && selectedId ? pathToNode(doc.nodes, selectedId).at(-1) ?? null : null),
    [doc, selectedId]
  );
  const path = useMemo(
    () => (doc && selectedId ? pathToNode(doc.nodes, selectedId) : []),
    [doc, selectedId]
  );
  const code = useMemo(() => (doc ? buildCode(doc) : null), [doc]);

  const parentInfo = useMemo(
    () => (doc && selected ? findParent(doc.nodes, selected.id) : null),
    [doc, selected]
  );

  const formFields = useMemo(() => {
    const out: WebNode[] = [];
    const visit = (list: WebNode[]) => {
      for (const item of list) {
        if (item.type === "input" || item.type === "textarea") out.push(item);
        visit(item.children);
      }
    };
    if (doc) visit(doc.nodes);
    return out;
  }, [doc]);

  const setStyle = (patch: NodeStyle) => {
    if (selected) updateStyle(selected.id, patch);
  };

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code[codeTab]);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const convertHtml = () => {
    setHtmlApplied(null);
    setHtmlWarnings([]);
    try {
      const result = htmlToBlocks(htmlDraft);
      const hasContent = (doc?.nodes.length ?? 0) > 0;
      if (
        hasContent &&
        !window.confirm(
          "Replace every block on this page with the blocks converted from your HTML? You can undo this with Ctrl/Cmd + Z."
        )
      ) {
        return;
      }
      replaceNodes(result.nodes);
      setHtmlWarnings(result.warnings);
      setHtmlError(null);
      setHtmlApplied(
        `Converted ${countNodes(result.nodes)} block${countNodes(result.nodes) === 1 ? "" : "s"}.`
      );
      setHtmlDraft("");
    } catch (error) {
      setHtmlError(
        error instanceof HtmlParseError
          ? error.message
          : "That HTML could not be converted. Check that every tag is closed."
      );
    }
  };

  if (!doc) {
    return <div className="wb-panel wb-inspector" />;
  }

  return (
    <div className="wb-panel wb-inspector">
      <div className="wb-panel-head">
        <h2 className="label">Inspector</h2>
        <span className="wb-count">{countNodes(doc.nodes)} blocks</span>
      </div>

      <datalist id="wb-colour-suggestions">
        {SUGGESTED_COLOURS.map((colour) => (
          <option key={colour} value={colour} />
        ))}
      </datalist>

      {selected && (
        <nav className="wb-breadcrumb" aria-label="Selected element path">
          {path.map((node, index) => (
            <span key={node.id}>
              {index > 0 && <span className="wb-crumb-sep">›</span>}
              <button
                type="button"
                className={`wb-crumb${node.id === selected.id ? " is-active" : ""}`}
                onClick={() => select(node.id)}
              >
                {nodeLabel(node.type)}
              </button>
            </span>
          ))}
        </nav>
      )}

      <div className="wb-tabs" role="tablist" aria-label="Inspector sections">
        {(["style", "theme", "code", "coach"] as InspectorTab[]).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            className={`wb-tab${tab === value ? " is-active" : ""}`}
            onClick={() => setTab(value)}
            data-testid={`inspector-tab-${value}`}
          >
            {TAB_LABEL[value]}
          </button>
        ))}
      </div>

      <div className="wb-inspector-body">
        {tab === "style" && !selected && (
          <div className="wb-empty-inspector">
            <p className="wb-hint">
              Select an element on the canvas to edit it. You can also pick one
              from the page outline:
            </p>
            <Outline nodes={doc.nodes} selectedId={selectedId} onSelect={select} />
          </div>
        )}

        {tab === "style" && selected && (
          <>
            <section className="wb-section">
              <h3 className="wb-section-title">{nodeLabel(selected.type)} content</h3>

              {["heading", "paragraph", "button", "link", "label", "checkbox", "navbar", "footer"].includes(
                selected.type
              ) && (
                <Row label={selected.type === "navbar" ? "Brand text" : selected.type === "footer" ? "Footer text" : "Text"}>
                  {selected.type === "paragraph" ? (
                    <textarea
                      className="input wb-textarea"
                      rows={3}
                      value={selected.text ?? ""}
                      onChange={(event) => update(selected.id, { text: event.target.value })}
                    />
                  ) : (
                    <input
                      className="input"
                      value={selected.text ?? ""}
                      onChange={(event) => update(selected.id, { text: event.target.value })}
                    />
                  )}
                </Row>
              )}

              {selected.type === "heading" && (
                <Row label="Heading level" hint="Use one H1 per page, then H2 for sections.">
                  <select
                    className="input"
                    value={selected.level ?? 2}
                    onChange={(event) =>
                      update(selected.id, { level: Number(event.target.value) as 1 | 2 | 3 })
                    }
                  >
                    <option value={1}>H1 — page title</option>
                    <option value={2}>H2 — section title</option>
                    <option value={3}>H3 — small title</option>
                  </select>
                </Row>
              )}

              {selected.type === "link" && (
                <Row label="Link address" hint="Use https:// or mailto: — unsafe links are removed.">
                  <input
                    className="input"
                    value={selected.href ?? ""}
                    placeholder="https://example.com"
                    onChange={(event) => update(selected.id, { href: event.target.value })}
                  />
                </Row>
              )}

              {selected.type === "image" && (
                <>
                  <Row label="Image address" hint="Paste a https:// image URL or a data: image.">
                    <input
                      className="input"
                      value={selected.src ?? ""}
                      placeholder="https://…"
                      onChange={(event) => update(selected.id, { src: event.target.value })}
                    />
                  </Row>
                  <Row label="Alt text" hint="Describe the picture for screen readers.">
                    <input
                      className="input"
                      value={selected.alt ?? ""}
                      onChange={(event) => update(selected.id, { alt: event.target.value })}
                    />
                  </Row>
                </>
              )}

              {selected.type === "label" && (
                <Row
                  label="Connects to field"
                  hint="Pick the input this label names. The for/id pair is what makes it a real label."
                >
                  <select
                    className="input"
                    value={selected.htmlFor ?? ""}
                    onChange={(event) =>
                      update(selected.id, { htmlFor: event.target.value || undefined })
                    }
                  >
                    <option value="">Not connected yet</option>
                    {formFields.map((field) => (
                      <option key={field.id} value={field.id}>
                        {field.name || field.placeholder || field.type} ({field.id.slice(-4)})
                      </option>
                    ))}
                  </select>
                </Row>
              )}

              {selected.type === "input" && (
                <>
                  <Row label="Field label" hint="Add a Label block above this field and connect it here.">
                    <span className="wb-field-hint">
                      {formFields.some((field) => field.id === selected.id)
                        ? "Use a Label block, then choose this field in its “Connects to field” menu."
                        : "Add a Label block above this field."}
                    </span>
                  </Row>
                  <Row label="Placeholder" hint="An example only — it is not a label.">
                    <input
                      className="input"
                      value={selected.placeholder ?? ""}
                      onChange={(event) => update(selected.id, { placeholder: event.target.value })}
                    />
                  </Row>
                  <Row label="Field type">
                    <select
                      className="input"
                      value={selected.inputType ?? "text"}
                      onChange={(event) =>
                        update(selected.id, {
                          inputType: event.target.value as WebNode["inputType"],
                        })
                      }
                    >
                      <option value="text">Text</option>
                      <option value="email">Email</option>
                      <option value="password">Password</option>
                      <option value="tel">Telephone</option>
                      <option value="number">Number</option>
                      <option value="search">Search</option>
                    </select>
                  </Row>
                  <Row label="Name" hint="The key a server receives, e.g. email.">
                    <input
                      className="input"
                      value={selected.name ?? ""}
                      onChange={(event) => update(selected.id, { name: event.target.value })}
                    />
                  </Row>
                  <Row label="Autocomplete" hint="Helps password managers, e.g. username, email, current-password.">
                    <input
                      className="input"
                      value={selected.autocomplete ?? ""}
                      onChange={(event) => update(selected.id, { autocomplete: event.target.value })}
                    />
                  </Row>
                  <Row label="Required">
                    <input
                      type="checkbox"
                      checked={selected.required !== false}
                      onChange={(event) => update(selected.id, { required: event.target.checked })}
                    />
                  </Row>
                </>
              )}

              {selected.type === "textarea" && (
                <>
                  <Row label="Placeholder" hint="An example only — add a real Label block too.">
                    <input
                      className="input"
                      value={selected.placeholder ?? ""}
                      onChange={(event) => update(selected.id, { placeholder: event.target.value })}
                    />
                  </Row>
                  <Row label="Name">
                    <input
                      className="input"
                      value={selected.name ?? ""}
                      onChange={(event) => update(selected.id, { name: event.target.value })}
                    />
                  </Row>
                  <Row label="Visible rows">
                    <NumberInput
                      value={selected.rows ?? 4}
                      min={2}
                      max={12}
                      suffix="rows"
                      onChange={(rows) => update(selected.id, { rows })}
                    />
                  </Row>
                  <Row label="Required">
                    <input
                      type="checkbox"
                      checked={selected.required !== false}
                      onChange={(event) => update(selected.id, { required: event.target.checked })}
                    />
                  </Row>
                </>
              )}
            </section>

            <section className="wb-section">
              <h3 className="wb-section-title">Style</h3>

              <div className="wb-two">
                <Row label="Text colour">
                  <ColourInput value={selected.style.color} onChange={(color) => setStyle({ color })} />
                </Row>
                <Row label="Background">
                  <ColourInput
                    value={selected.style.background}
                    onChange={(background) => setStyle({ background })}
                  />
                </Row>
              </div>

              <div className="wb-two">
                <Row label="Font size">
                  <NumberInput
                    value={selected.style.fontSize}
                    min={8}
                    max={120}
                    suffix="px"
                    placeholder="auto"
                    onChange={(fontSize) => setStyle({ fontSize })}
                  />
                </Row>
                <Row label="Weight">
                  <select
                    className="input"
                    value={selected.style.fontWeight ?? ""}
                    onChange={(event) =>
                      setStyle({
                        fontWeight: event.target.value ? Number(event.target.value) : undefined,
                      })
                    }
                  >
                    <option value="">Default</option>
                    <option value={400}>Regular</option>
                    <option value={600}>Semibold</option>
                    <option value={700}>Bold</option>
                    <option value={800}>Extra bold</option>
                  </select>
                </Row>
              </div>

              <div className="wb-two">
                <Row label="Padding">
                  <NumberInput
                    value={selected.style.padding}
                    min={0}
                    max={160}
                    suffix="px"
                    placeholder="auto"
                    onChange={(padding) => setStyle({ padding })}
                  />
                </Row>
                <Row label="Corner radius">
                  <NumberInput
                    value={selected.style.radius}
                    min={0}
                    max={80}
                    suffix="px"
                    placeholder="0"
                    onChange={(radius) => setStyle({ radius })}
                  />
                </Row>
              </div>

              <div className="wb-two">
                <Row label="Alignment">
                  <select
                    className="input"
                    value={selected.style.align ?? ""}
                    onChange={(event) =>
                      setStyle({
                        align: (event.target.value || undefined) as NodeStyle["align"],
                      })
                    }
                  >
                    <option value="">Default</option>
                    <option value="left">Left</option>
                    <option value="center">Centre</option>
                    <option value="right">Right</option>
                  </select>
                </Row>
                <Row label="Gap">
                  <NumberInput
                    value={selected.style.gap}
                    min={0}
                    max={80}
                    suffix="px"
                    placeholder="none"
                    onChange={(gap) => setStyle({ gap })}
                  />
                </Row>
              </div>

              <Row label="Width" hint="Try 100%, 420px or auto.">
                <input
                  className="input"
                  value={selected.style.width ?? ""}
                  placeholder="auto"
                  onChange={(event) => setStyle({ width: event.target.value.trim() || undefined })}
                />
              </Row>

              <Row label="Margin" hint="CSS shorthand, e.g. 24px auto.">
                <input
                  className="input"
                  value={selected.style.margin ?? ""}
                  placeholder="0"
                  onChange={(event) => setStyle({ margin: event.target.value.trim() || undefined })}
                />
              </Row>

              {isContainer(selected) && (
                <Row label="Columns" hint="Turn the children into a grid.">
                  <select
                    className="input"
                    value={selected.style.grid ?? ""}
                    onChange={(event) =>
                      setStyle({
                        grid: event.target.value ? Number(event.target.value) : undefined,
                      })
                    }
                  >
                    <option value="">Stacked</option>
                    <option value={2}>2 columns</option>
                    <option value={3}>3 columns</option>
                    <option value={4}>4 columns</option>
                  </select>
                </Row>
              )}

              <label className="wb-check">
                <input
                  type="checkbox"
                  checked={!!selected.style.border}
                  onChange={(event) => setStyle({ border: event.target.checked || undefined })}
                />
                Show a border
              </label>
            </section>

            <section className="wb-section">
              <h3 className="wb-section-title">Arrange</h3>
              <div className="wb-actions">
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => move(selected.id, -1)}
                  disabled={!parentInfo || parentInfo.index === 0}
                >
                  ↑ Move up
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => move(selected.id, 1)}
                  disabled={!parentInfo || parentInfo.index === parentInfo.list.length - 1}
                >
                  ↓ Move down
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => duplicate(selected.id)}>
                  Duplicate
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(selected.id)}>
                  Delete
                </button>
              </div>
              <p className="wb-field-hint">
                Keyboard: Delete removes, Alt + ↑/↓ moves, Ctrl/Cmd + Z undoes.
              </p>
            </section>
          </>
        )}

        {tab === "theme" && <ThemePanel />}

        {tab === "coach" && <CoachPanel onShowCode={() => setTab("code")} />}

        {tab === "code" && code && (
          <div className="wb-code">
            <div className="wb-code-tabs">
              {(["html", "css", "js"] as CodeTab[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`wb-code-tab${codeTab === value ? " is-active" : ""}`}
                  onClick={() => setCodeTab(value)}
                >
                  {value.toUpperCase()}
                </button>
              ))}
              <button type="button" className="btn btn-ghost btn-sm wb-copy" onClick={copyCode}>
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            {codeTab === "html" ? (
              <CodeViewer html={code.html} />
            ) : (
              <pre className="codeblock wb-codeblock">
                <code>{code[codeTab]}</code>
              </pre>
            )}
            <p className="wb-field-hint">
              This is the real code for your page — the preview and the export
              use exactly this output.
            </p>

            <section className="wb-section wb-html-import">
              <h3 className="wb-section-title">Turn HTML into blocks</h3>
              <p className="wb-field-hint">
                Paste a fragment of HTML to convert the supported parts into
                editable blocks. Headings, paragraphs, links, images, forms and
                sections work. Unsupported tags are refused rather than skipped,
                and your pasted code stays here so nothing is lost.
              </p>
              <label className="wb-field">
                <span>HTML to convert</span>
                <textarea
                  className="input wb-html-draft"
                  rows={7}
                  spellCheck={false}
                  value={htmlDraft}
                  onChange={(event) => {
                    setHtmlDraft(event.target.value);
                    setHtmlApplied(null);
                  }}
                  placeholder={'<h1>Hello</h1>\n<p>A paragraph of text.</p>'}
                />
              </label>
              <div className="wb-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={convertHtml}
                  disabled={!htmlDraft.trim()}
                >
                  Convert and replace page
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setHtmlDraft("");
                    setHtmlError(null);
                    setHtmlWarnings([]);
                    setHtmlApplied(null);
                  }}
                  disabled={!htmlDraft && !htmlError && !htmlApplied}
                >
                  Clear
                </button>
              </div>
              {htmlError && (
                <p className="wb-html-error" role="alert">
                  {htmlError}
                </p>
              )}
              {htmlApplied && (
                <p className="wb-html-ok" role="status">
                  {htmlApplied}
                </p>
              )}
              {htmlWarnings.length > 0 && (
                <ul className="wb-html-warnings">
                  {htmlWarnings.map((warning) => (
                    <li key={warning}>{warning}</li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

      </div>
    </div>
  );
}
