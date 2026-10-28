// ─────────────────────────────────────────────────────────────
// Code Lab challenges and "Recreate it" tasks.
//
// Every star is a small, live check on the child's own project. The
// checks read the block tree and the compiled code, so they reward
// understanding rather than exact copying.
// ─────────────────────────────────────────────────────────────

import { nearestHtmlAbove, walkBlocks } from "./project";
import type {
  LabBlock,
  LabChallenge,
  LabCompileResult,
  LabProject,
  LabRecreateTask,
} from "./types";

export function allBlocks(project: LabProject): LabBlock[] {
  const out: LabBlock[] = [];
  walkBlocks(project.blocks, (block) => out.push(block));
  return out;
}

export function blocksOfType(project: LabProject, type: string): LabBlock[] {
  return allBlocks(project).filter((block) => block.type === type);
}

export function hasType(project: LabProject, type: string): boolean {
  return blocksOfType(project, type).length > 0;
}

export function hasAnyType(project: LabProject, types: string[]): boolean {
  return types.some((type) => hasType(project, type));
}

export function attachedToType(
  project: LabProject,
  block: LabBlock,
  type: string
): boolean {
  return nearestHtmlAbove(project, block.id)?.type === type;
}

export function anyAttached(
  project: LabProject,
  types: string[],
  targetTypes: string[]
): boolean {
  return allBlocks(project).some(
    (block) =>
      types.includes(block.type) &&
      targetTypes.some((target) => attachedToType(project, block, target))
  );
}

export function childTypes(block: LabBlock): string[] {
  return [
    ...(block.children ?? []).map((child) => child.type),
    ...(block.elseChildren ?? []).map((child) => child.type),
  ];
}

export function hasChild(block: LabBlock, type: string): boolean {
  return childTypes(block).includes(type);
}

export function codeIncludes(
  compiled: LabCompileResult,
  tab: "html" | "css" | "js",
  needle: string
): boolean {
  return compiled[tab].text.toLowerCase().includes(needle.toLowerCase());
}

export function countBlocks(project: LabProject, type: string): number {
  return blocksOfType(project, type).length;
}

export function usesLayout(project: LabProject): boolean {
  return hasAnyType(project, ["css_display", "css_grid"]) ||
    hasType(project, "css_flex_direction") ||
    hasType(project, "css_justify");
}

export function usesImage(project: LabProject): boolean {
  return blocksOfType(project, "html_image").some(
    (block) => (block.fields.src ?? "").length > 0
  );
}

export function imageAltText(project: LabProject): boolean {
  return blocksOfType(project, "html_image").some(
    (block) => (block.fields.alt ?? "").trim().length >= 4
  );
}

const htmlTracks = ["html_heading", "html_subheading"];

export const LAB_CHALLENGES: LabChallenge[] = [
  {
    id: "first-page",
    title: "Your first page",
    prompt: "Build a page with a big heading, a coloured heading and a message in the console.",
    hint: "Add a Big heading, then a Text colour block right below it, then Log a message.",
    stars: [
      {
        label: "Add a big heading",
        check: (project) => hasType(project, "html_heading"),
      },
      {
        label: "Colour your heading",
        check: (project) =>
          anyAttached(project, ["css_color", "css_background"], ["html_heading"]),
      },
      {
        label: "Log a message",
        check: (project, compiled) =>
          hasType(project, "js_console") &&
          codeIncludes(compiled, "js", "console.log"),
      },
    ],
  },
  {
    id: "click-magic",
    title: "Click magic",
    prompt: "Make a button that changes a heading when it is clicked.",
    hint: "Add a Button and a Big heading, then a When clicked block. Put Change text inside it.",
    stars: [
      {
        label: "Add a clickable button",
        check: (project) =>
          blocksOfType(project, "html_button").some((block) =>
            (block.fields.text ?? "").trim().length > 0
          ),
      },
      {
        label: "Listen for a click",
        check: (project) =>
          blocksOfType(project, "js_event").some(
            (block) =>
              block.fields.event === "click" &&
              (block.children ?? []).length > 0
          ),
      },
      {
        label: "Change text inside the click",
        check: (project, compiled) =>
          blocksOfType(project, "js_event").some((block) =>
            hasChild(block, "js_text")
          ) && codeIncludes(compiled, "js", "textContent"),
      },
    ],
  },
  {
    id: "loop-the-beat",
    title: "Loop the beat",
    prompt: "Repeat a message five times, then wait a second and show a pop-up.",
    hint: "Use Repeat with 5 inside it, and a Wait block with a Pop-up inside.",
    stars: [
      {
        label: "Add a repeat loop",
        check: (project) =>
          blocksOfType(project, "js_repeat").some(
            (block) =>
              Number(block.fields.times) >= 1 && Number(block.fields.times) <= 50
          ),
      },
      {
        label: "Put something inside the loop",
        check: (project) =>
          blocksOfType(project, "js_repeat").some(
            (block) => (block.children ?? []).length > 0
          ),
      },
      {
        label: "Wait before a pop-up",
        check: (project) =>
          blocksOfType(project, "js_wait").some(
            (block) => hasChild(block, "js_alert")
          ),
      },
    ],
  },
  {
    id: "form-friend",
    title: "Form friend",
    prompt: "Make a form with a label, an input box and a button. Style the form.",
    hint: "Add a Form, then drop a Field label, an Input box and a Button inside. Add Background after the form.",
    stars: [
      {
        label: "Add a form wrapper",
        check: (project) =>
          blocksOfType(project, "html_form").some(
            (block) => (block.children ?? []).length >= 2
          ),
      },
      {
        label: "Include a label and input",
        check: (project) =>
          blocksOfType(project, "html_form").some(
            (block) =>
              hasChild(block, "html_label") &&
              (hasChild(block, "html_input") || hasChild(block, "html_textarea"))
          ),
      },
      {
        label: "Style the form",
        check: (project) =>
          anyAttached(
            project,
            ["css_background", "css_padding", "css_radius", "css_border"],
            ["html_form"]
          ),
      },
    ],
  },
  {
    id: "photo-card",
    title: "Photo card",
    prompt: "Make a card with a picture and a short description, with rounded corners.",
    hint: "Choose a Picture, add a Paragraph below it, then Rounded corners and Padding after the box.",
    stars: [
      {
        label: "Choose a picture",
        check: (project) => usesImage(project),
      },
      {
        label: "Describe the picture",
        check: (project) => imageAltText(project),
      },
      {
        label: "Round the card",
        check: (project) =>
          hasType(project, "css_radius") &&
          (usesLayout(project) || hasType(project, "css_padding")),
      },
    ],
  },
  {
    id: "class-act",
    title: "Class act",
    track: "oop",
    prompt: "Create a class with a constructor and a method, then make one object.",
    hint: "Use Class card, put a Constructor and a Method inside, then Make an object at the end.",
    stars: [
      {
        label: "Make a class",
        check: (project) =>
          blocksOfType(project, "oop_class").some(
            (block) => hasChild(block, "oop_constructor")
          ),
      },
      {
        label: "Add a method",
        check: (project) =>
          blocksOfType(project, "oop_class").some((block) =>
            hasChild(block, "oop_method")
          ),
      },
      {
        label: "Create an object",
        check: (project, compiled) =>
          hasType(project, "oop_new") && codeIncludes(compiled, "js", "new "),
      },
    ],
  },
  {
    id: "gallery-grid",
    title: "Gallery grid",
    prompt: "Make a gallery with three equal columns and some space between the pictures.",
    hint: "Add a Box, then Layout mode: Grid, Grid columns: 3 and Gap after it.",
    stars: [
      {
        label: "Use a grid layout",
        check: (project) =>
          blocksOfType(project, "css_display").some(
            (block) => block.fields.display === "grid"
          ),
      },
      {
        label: "Make three columns",
        check: (project) =>
          blocksOfType(project, "css_grid").some(
            (block) => Number(block.fields.columns) === 3
          ),
      },
      {
        label: "Add breathing room",
        check: (project) => hasType(project, "css_gap"),
      },
    ],
  },
  {
    id: "whole-story",
    title: "A whole story",
    prompt: "Build a complete page with a header, a main area and a footer.",
    hint: "Use Page header, Main area and Footer. Put headings and paragraphs inside them.",
    stars: [
      {
        label: "Add page landmarks",
        check: (project) =>
          hasAnyType(project, ["html_header", "html_nav"]) &&
          hasType(project, "html_main"),
      },
      {
        label: "Write a heading and a paragraph",
        check: (project) =>
          hasAnyType(project, htmlTracks) && hasType(project, "html_paragraph"),
      },
      {
        label: "Finish with a footer",
        check: (project) => hasType(project, "html_footer"),
      },
    ],
  },
];

function svg(inner: string, background = "#f4f1ff"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" role="img" aria-label="Picture to recreate">
  <rect width="320" height="220" rx="16" fill="${background}"/>
  ${inner}
</svg>`;
}

export const LAB_RECREATE_TASKS: LabRecreateTask[] = [
  {
    id: "recreate-login",
    title: "Recreate: the login card",
    prompt: "Rebuild this friendly sign-in card using a form, two inputs and a button.",
    hint: "A Form wrapper holds the boxes. Add Background, Padding and Rounded corners after the form.",
    picture: svg(`
  <rect x="58" y="34" width="204" height="152" rx="14" fill="#ffffff" stroke="#ded8ff"/>
  <text x="160" y="66" text-anchor="middle" font-family="system-ui" font-size="17" font-weight="700" fill="#2a1d57">Welcome back</text>
  <rect x="78" y="84" width="164" height="24" rx="6" fill="#f0eeff"/>
  <rect x="78" y="116" width="164" height="24" rx="6" fill="#f0eeff"/>
  <rect x="78" y="150" width="164" height="24" rx="12" fill="#9966ff"/>
  <text x="160" y="166" text-anchor="middle" font-family="system-ui" font-size="11" font-weight="700" fill="#ffffff">Log in</text>`),
    stars: [
      {
        label: "Form with two inputs",
        check: (project) =>
          blocksOfType(project, "html_form").some(
            (block) =>
              (block.children ?? []).filter((child) => child.type === "html_input")
                .length >= 2
          ),
      },
      {
        label: "A submit button",
        check: (project) =>
          blocksOfType(project, "html_form").some((block) =>
            hasChild(block, "html_button")
          ),
      },
      {
        label: "Card styling",
        check: (project) =>
          anyAttached(
            project,
            ["css_background", "css_padding", "css_radius"],
            ["html_form"]
          ),
      },
    ],
  },
  {
    id: "recreate-portfolio",
    title: "Recreate: the mini portfolio",
    prompt: "Rebuild this portfolio page with a header, a picture, a paragraph and three cards.",
    hint: "Try a Header wrapper, then Main area. A Grid with three columns is perfect for the cards.",
    picture: svg(`
  <rect x="28" y="24" width="264" height="28" rx="7" fill="#4c97ff"/>
  <circle cx="76" cy="94" r="24" fill="#ffd7a8"/>
  <rect x="112" y="78" width="146" height="10" rx="5" fill="#2a1d57"/>
  <rect x="112" y="96" width="110" height="8" rx="4" fill="#9a93b5"/>
  <rect x="28" y="132" width="76" height="58" rx="8" fill="#9966ff"/>
  <rect x="122" y="132" width="76" height="58" rx="8" fill="#ff8c1a"/>
  <rect x="216" y="132" width="76" height="58" rx="8" fill="#4c97ff"/>`, "#f4fbff"),
    stars: [
      {
        label: "Header and main area",
        check: (project) =>
          hasType(project, "html_header") && hasType(project, "html_main"),
      },
      {
        label: "Picture and words",
        check: (project) =>
          usesImage(project) && hasType(project, "html_paragraph"),
      },
      {
        label: "Three-column grid",
        check: (project) =>
          blocksOfType(project, "css_grid").some(
            (block) => Number(block.fields.columns) === 3
          ) && usesLayout(project),
      },
    ],
  },
  {
    id: "recreate-game",
    title: "Recreate: the click game",
    prompt: "Rebuild this tiny game: a score, a big box and a button that changes the score.",
    hint: "Put a When clicked wrapper under the Button, then Change a variable inside it.",
    picture: svg(`
  <rect x="28" y="24" width="264" height="34" rx="8" fill="#1e1e2e"/>
  <text x="44" y="46" font-family="system-ui" font-size="14" font-weight="700" fill="#7ef0b2">Score: 0</text>
  <circle cx="160" cy="112" r="42" fill="#ff8c1a"/>
  <circle cx="146" cy="102" r="6" fill="#2a1d57"/>
  <circle cx="174" cy="102" r="6" fill="#2a1d57"/>
  <path d="M144 124 q16 14 32 0" stroke="#2a1d57" stroke-width="4" fill="none" stroke-linecap="round"/>
  <rect x="104" y="172" width="112" height="28" rx="14" fill="#4c97ff"/>
  <text x="160" y="191" text-anchor="middle" font-family="system-ui" font-size="12" font-weight="700" fill="#071426">Tap me!</text>`, "#fff7ed"),
    stars: [
      {
        label: "A score variable",
        check: (project) =>
          blocksOfType(project, "js_let").some(
            (block) => /score|point/i.test(block.fields.name ?? "")
          ),
      },
      {
        label: "A button with a click",
        check: (project) =>
          blocksOfType(project, "js_event").some(
            (block) =>
              block.fields.event === "click" &&
              (block.children ?? []).length > 0
          ),
      },
      {
        label: "Change the score",
        check: (project) =>
          blocksOfType(project, "js_change").some((block) =>
            /score|point/i.test(block.fields.name ?? "")
          ),
      },
    ],
  },
];

export function challengeById(id: string): LabChallenge | undefined {
  return LAB_CHALLENGES.find((challenge) => challenge.id === id);
}

export function recreateById(id: string): LabRecreateTask | undefined {
  return LAB_RECREATE_TASKS.find((task) => task.id === id);
}

/** Star masks persist as one small integer per challenge (bits 1..7). */
export function starCount(mask: number): number {
  let count = 0;
  for (let bit = 0; bit < 3; bit++) {
    if (mask & (1 << bit)) count += 1;
  }
  return count;
}

export function hasStar(mask: number, index: number): boolean {
  return (mask & (1 << index)) !== 0;
}

export function evaluateStars(
  challenge: LabChallenge | LabRecreateTask,
  project: LabProject,
  compiled: LabCompileResult
): boolean[] {
  return challenge.stars.map((star) => {
    try {
      return star.check(project, compiled);
    } catch {
      return false;
    }
  });
}

export function maskFromEarned(earned: boolean[], previous = 0): number {
  let mask = previous;
  earned.forEach((ok, index) => {
    if (ok) mask |= 1 << index;
  });
  return mask & 0b111;
}
