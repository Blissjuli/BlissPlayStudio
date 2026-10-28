import { describe, expect, it } from "vitest";
import { compileProject } from "@/lib/lab/compile";
import {
  LAB_CHALLENGES,
  LAB_RECREATE_TASKS,
  evaluateStars,
  maskFromEarned,
  starCount,
} from "@/lib/lab/challenges";
import { makeLabBlock } from "@/lib/lab/registry";
import type { LabBlock, LabProject } from "@/lib/lab/types";

let counter = 0;

function block(
  type: string,
  fields: Record<string, string> = {},
  children: LabBlock[] = []
): LabBlock {
  const made = makeLabBlock(type, `b_chal_${(counter += 1)}`);
  if (!made) throw new Error(`Unknown block type: ${type}`);
  made.fields = { ...made.fields, ...fields };
  made.children = children;
  return made;
}

function project(blocks: LabBlock[]): LabProject {
  return { version: 1, title: "Challenge", blocks };
}

function starsFor(id: string, blocks: LabBlock[]): boolean[] {
  const task =
    LAB_CHALLENGES.find((item) => item.id === id) ??
    LAB_RECREATE_TASKS.find((item) => item.id === id);
  if (!task) throw new Error(`Unknown challenge: ${id}`);
  const plan = project(blocks);
  return evaluateStars(task, plan, compileProject(plan));
}

const TINY_PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==";

describe("Code Lab challenge checkers", () => {
  it("awards all three stars for the first page", () => {
    expect(
      starsFor("first-page", [
        block("html_heading", { text: "Hi" }),
        block("css_color", { color: "#ff0000" }),
        block("js_console", { text: "Hello" }),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks click blocks inside the event", () => {
    expect(
      starsFor("click-magic", [
        block("html_button", { text: "Tap" }),
        block("js_event", { event: "click" }, [
          block("js_text", { text: "Changed" }),
        ]),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks loops, waits and pop-ups", () => {
    expect(
      starsFor("loop-the-beat", [
        block("html_heading"),
        block("js_repeat", { times: "5" }, [
          block("js_console", { text: "Beat" }),
        ]),
        block("js_wait", { ms: "1000" }, [block("js_alert", { text: "Hi" })]),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks form children and styling attached to the form", () => {
    const form = block("html_form", {}, [
      block("html_label", { text: "Name" }),
      block("html_input", { placeholder: "Name" }),
      block("html_button", { text: "Send" }),
    ]);
    expect(
      starsFor("form-friend", [
        form,
        block("css_padding", { size: "16" }),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks pictures, alt text and card styling", () => {
    expect(
      starsFor("photo-card", [
        block("html_div", { text: "Card" }, [
          block("html_image", { src: TINY_PNG, alt: "My cat sleeping" }),
        ]),
        block("css_radius", { radius: "18" }),
        block("css_padding", { size: "12" }),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks OOP classes and objects", () => {
    expect(
      starsFor("class-act", [
        block("oop_class", { name: "Hero" }, [
          block("oop_constructor", { params: "name" }),
          block("oop_method", { name: "introduce" }),
        ]),
        block("oop_new", { varName: "hero", className: "Hero", args: "Ada" }),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks grid layouts", () => {
    expect(
      starsFor("gallery-grid", [
        block("html_div"),
        block("css_display", { display: "grid" }),
        block("css_grid", { columns: "3" }),
        block("css_gap", { size: "12" }),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks page landmarks, headings and footer", () => {
    expect(
      starsFor("whole-story", [
        block("html_header", {}, [block("html_heading")]),
        block("html_main", {}, [block("html_paragraph")]),
        block("html_footer"),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks the recreate-the-login card", () => {
    const form = block("html_form", {}, [
      block("html_input"),
      block("html_input", { type: "password" }),
      block("html_button", { text: "Log in" }),
    ]);
    expect(
      starsFor("recreate-login", [
        form,
        block("css_background", { color: "#ffffff" }),
        block("css_radius", { radius: "14" }),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks the recreate-the-portfolio page", () => {
    expect(
      starsFor("recreate-portfolio", [
        block("html_header", {}, [block("html_heading")]),
        block("html_main", {}, [
          block("html_image", { src: TINY_PNG, alt: "Me" }),
          block("html_paragraph", { text: "Hello" }),
        ]),
        block("css_display", { display: "grid" }),
        block("css_grid", { columns: "3" }),
      ])
    ).toEqual([true, true, true]);
  });

  it("checks the recreate-the-click-game task", () => {
    expect(
      starsFor("recreate-game", [
        block("html_button", { text: "Tap me" }),
        block("js_let", { name: "score", value: "0" }),
        block("js_event", { event: "click" }, [
          block("js_change", { name: "score", delta: "1" }),
        ]),
      ])
    ).toEqual([true, true, true]);
  });

  it("does not award stars for an empty project", () => {
    for (const challenge of LAB_CHALLENGES) {
      expect(starsFor(challenge.id, [])).toEqual([false, false, false]);
    }
  });

  it("keeps earned stars when merging masks", () => {
    expect(maskFromEarned([true, false, true])).toBe(5);
    expect(maskFromEarned([false, true, false], 5)).toBe(7);
    expect(maskFromEarned([], 4)).toBe(4);
    expect(starCount(0)).toBe(0);
    expect(starCount(7)).toBe(3);
  });
});
