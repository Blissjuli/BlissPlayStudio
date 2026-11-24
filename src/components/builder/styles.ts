// Maps a node's style bag to React inline styles so the canvas and the
// generated CSS stay visually identical.

import type { CSSProperties } from "react";
import { safeCssValue } from "@/lib/webbuilder/code";
import { themeColour } from "@/lib/webbuilder/theme";
import type { NodeStyle } from "@/lib/webbuilder/types";

export function styleToCss(style: NodeStyle): CSSProperties {
  const css: CSSProperties = {};

  const background = themeColour(safeCssValue(style.background));
  const color = themeColour(safeCssValue(style.color));
  const width = safeCssValue(style.width);
  const margin = safeCssValue(style.margin);

  if (background) css.background = background;
  if (color) css.color = color;
  if (style.fontSize) css.fontSize = `${style.fontSize}px`;
  if (style.fontWeight) css.fontWeight = style.fontWeight;
  if (style.padding !== undefined) css.padding = `${style.padding}px`;
  if (style.radius !== undefined) css.borderRadius = `${style.radius}px`;
  if (style.align) css.textAlign = style.align;
  if (width) css.width = width;
  if (margin) css.margin = margin;
  if (style.border) css.border = "1px solid var(--wb-border, #30264f)";

  if (style.grid) {
    css.display = "grid";
    css.gridTemplateColumns = `repeat(${style.grid}, minmax(0, 1fr))`;
    if (style.gap !== undefined) css.gap = `${style.gap}px`;
  } else if (style.gap !== undefined || style.direction) {
    css.display = "flex";
    css.flexDirection = style.direction ?? "column";
    if (style.gap !== undefined) css.gap = `${style.gap}px`;
  }

  return css;
}

/** Human label for the breadcrumb: "Section › Heading". */
export function nodeLabel(type: string): string {
  const labels: Record<string, string> = {
    section: "Section",
    card: "Card",
    form: "Form",
    navbar: "Navbar",
    footer: "Footer",
    heading: "Heading",
    paragraph: "Paragraph",
    button: "Button",
    image: "Image",
    input: "Input",
    textarea: "Message box",
    label: "Label",
    checkbox: "Checkbox",
    link: "Link",
    divider: "Divider",
  };
  return labels[type] ?? type;
}
