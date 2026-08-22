// Learning content — short, real lessons that connect game building
// to the actual HTML/CSS/JS the editor generates.

export type LessonLevel = "beginner" | "intermediate" | "advanced";

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain?: string;
}

export interface LessonSection {
  heading?: string;
  body?: string; // supports `inline code`
  code?: { lang: string; src: string };
  list?: string[];
}

export interface Lesson {
  id: string;
  level: LessonLevel;
  title: string;
  minutes: number;
  summary: string;
  sections: LessonSection[];
  quiz: QuizQuestion[];
}

export const LESSONS: Lesson[] = [
  // ── BEGINNER ─────────────────────────────────────────────────
  {
    id: "what-is-html",
    level: "beginner",
    title: "What is HTML?",
    minutes: 5,
    summary: "HTML is the skeleton of every website and every game object you drag onto the stage.",
    sections: [
      {
        body: "Every time you drag a **Player** or a **Platform** onto the Game Stage, BlissPlay writes real HTML for you. HTML describes *what things are*.",
      },
      {
        code: {
          lang: "html",
          src: `<div id="player" class="bp-obj"></div>\n<div id="enemy" class="bp-obj"></div>`,
        },
      },
      {
        body: "A `<div>` is a box. The `id` is its unique name — like giving your character a name tag so JavaScript can find it later.",
      },
      {
        list: [
          "`<div>` — a box / object",
          "`id=\"player\"` — unique name",
          "`class=\"bp-obj\"` — shared group name",
        ],
      },
    ],
    quiz: [
      {
        q: "What does HTML describe in your game?",
        options: ["How fast objects move", "What objects exist on the page", "The score of the game"],
        answer: 1,
        explain: "HTML is the structure — the 'what'. CSS styles it, JavaScript animates it.",
      },
    ],
  },
  {
    id: "what-is-css",
    level: "beginner",
    title: "What is CSS?",
    minutes: 6,
    summary: "CSS is the skin of your game: colors, sizes, shadows and animations.",
    sections: [
      {
        body: "When you change your player's color to blue, BlissPlay generates a CSS rule. CSS controls how things *look*.",
      },
      {
        code: {
          lang: "css",
          src: `#player {\n  left: 100px;\n  top: 200px;\n  width: 48px;\n  height: 48px;\n  background: #22d3ee; /* your blue! */\n}`,
        },
      },
      {
        body: "Each line is a **property**. `background` sets the color. `left` and `top` place the box on the stage using pixels (px).",
      },
    ],
    quiz: [
      {
        q: "Which CSS property sets an object's color?",
        options: ["color-name", "background", "paint"],
        answer: 1,
      },
    ],
  },
  {
    id: "what-is-js",
    level: "beginner",
    title: "What is JavaScript?",
    minutes: 7,
    summary: "JavaScript makes games playable: movement, collisions, score — all logic lives here.",
    sections: [
      {
        body: "HTML is the skeleton, CSS is the skin… **JavaScript is the brain**. When you add «When Arrow Right Pressed → Move Player», BlissPlay writes:",
      },
      {
        code: {
          lang: "js",
          src: `holdKey("right", function (dt) {\n  player.vx = 220; // px per second\n});`,
        },
      },
      {
        body: "A **function** is a recipe of steps. This one runs while the right arrow is held down, setting the player's horizontal speed (`vx`) to 220 pixels per second.",
      },
    ],
    quiz: [
      {
        q: "In BlissPlay's generated engine, what does `vx` mean?",
        options: ["Vertical speed", "Horizontal speed", "The player's name"],
        answer: 1,
      },
    ],
  },
  {
    id: "objects-events",
    level: "beginner",
    title: "Objects & Events",
    minutes: 8,
    summary: "Games listen. Events say WHEN something happens — rules say WHAT to do about it.",
    sections: [
      {
        body: "An **event** is something that happens: a key press, a click, two objects touching. A **rule** connects an event to actions.",
      },
      {
        list: [
          "**Event:** When Space is pressed",
          "**Action:** Jump with power 520",
          "**Event:** When Player touches Enemy",
          "**Action:** Decrease health by 1",
        ],
      },
      {
        body: "This pattern — *listen for event, then react* — is how ALL interactive software works, from Minecraft to Netflix.",
      },
    ],
    quiz: [
      {
        q: "\"When the player touches a coin\" is an example of…",
        options: ["A style", "An event", "A color"],
        answer: 1,
      },
    ],
  },

  // ── INTERMEDIATE ─────────────────────────────────────────────
  {
    id: "movement-physics",
    level: "intermediate",
    title: "Movement & Physics",
    minutes: 10,
    summary: "Gravity, velocity and jumping — the math that makes platformers feel right.",
    sections: [
      {
        body: "Your generated engine runs a **game loop** ~60 times per second. Each frame it applies gravity to speed up falling objects:",
      },
      {
        code: {
          lang: "js",
          src: `o.vy += GRAVITY * dt;   // fall faster and faster\no.y  += o.vy * dt;      // move down by speed × time`,
        },
      },
      {
        body: "`dt` means *delta time* — how long the last frame took. Multiplying by `dt` makes movement smooth on any computer, fast or slow. That trick is used by every professional game engine.",
      },
      {
        body: "Jumping simply sets `vy` to a big negative number (up = negative), then gravity pulls the player back down.",
      },
    ],
    quiz: [
      {
        q: "Why does the loop multiply by `dt`?",
        options: ["To make games harder", "So speed is the same on every device", "It looks cooler"],
        answer: 1,
      },
    ],
  },
  {
    id: "variables-score",
    level: "intermediate",
    title: "Variables: Score & Health",
    minutes: 8,
    summary: "Variables are boxes that remember numbers — like score and health.",
    sections: [
      {
        body: "A **variable** stores a value that can change. Your game has two built-in ones: `score` and `health`, living inside the `state` object.",
      },
      {
        code: {
          lang: "js",
          src: `state.score += 1;   // collect a coin!\nstate.health -= 1;  // touched an enemy!`,
        },
      },
      {
        body: "`+=` means *add to*. So `state.score += 1` reads \"add 1 to score\". The HUD (heads-up display) redraws itself whenever these change.",
      },
    ],
    quiz: [
      {
        q: "What does `state.score += 5` do?",
        options: ["Sets score to 5", "Adds 5 to the current score", "Deletes 5 points"],
        answer: 1,
      },
    ],
  },
  {
    id: "conditions",
    level: "intermediate",
    title: "If / Else Decisions",
    minutes: 9,
    summary: "The If block is a fork in the road: choose different actions based on a question.",
    sections: [
      {
        body: "An **if statement** asks a yes/no question. If the answer is true, the indented code runs:",
      },
      {
        code: {
          lang: "js",
          src: `if (state.score >= 3) {\n  endGame(true, "You win!");\n}`,
        },
      },
      {
        list: [
          "`>=` means *greater than or equal to*",
          "`<=` means *less than or equal to*",
          "`===` means *exactly equal to*",
        ],
      },
      {
        body: "Try it: add «If Score ≥ 3 → Win» to any rule and watch the generated code gain this exact block.",
      },
    ],
    quiz: [
      {
        q: "When does the if-branch run?",
        options: ["Always", "Only when the condition is true", "Never"],
        answer: 1,
      },
    ],
  },
  {
    id: "collision",
    level: "intermediate",
    title: "Collision Detection",
    minutes: 9,
    summary: "How does the game know two objects are touching? Rectangles overlapping!",
    sections: [
      {
        body: "Every object is a rectangle. Two rectangles **overlap** when one's edges cross into the other's. That's an AABB collision (Axis-Aligned Bounding Box):",
      },
      {
        code: {
          lang: "js",
          src: `function hits(a, b) {\n  return a.x < b.x + b.w && a.x + a.w > b.x &&\n         a.y < b.y + b.h && a.y + a.h > b.y;\n}`,
        },
      },
      {
        body: "The engine checks every pair of objects each frame and remembers which pairs were already touching, so a «Collision» event fires **once per touch** instead of 60 times per second.",
      },
    ],
    quiz: [
      {
        q: "Why does the engine track touching pairs?",
        options: ["To fire the event only once per touch", "To make collisions stronger", "For fun"],
        answer: 0,
      },
    ],
  },

  // ── ADVANCED ─────────────────────────────────────────────────
  {
    id: "loops-functions",
    level: "advanced",
    title: "Loops & Functions",
    minutes: 12,
    summary: "Repeat blocks become for-loops. Rules become functions. Read real code you wrote visually.",
    sections: [
      {
        body: "A **loop** repeats work. Your Repeat block compiles into a classic `for` loop:",
      },
      {
        code: {
          lang: "js",
          src: `for (var rep = 0; rep < 10; rep++) {\n  spawn("enemy");\n}`,
        },
      },
      {
        body: "Read it as: *start counting at 0; keep going while count < 10; add 1 each time.* Every pass runs the body once.",
      },
      {
        body: "Functions let you reuse recipes. The engine's `spawn()`, `jump()` and `destroy()` are functions YOU have been calling through blocks all along.",
      },
    ],
    quiz: [
      {
        q: "How many times does `for (var i = 0; i < 4; i++)` run?",
        options: ["3", "4", "5"],
        answer: 1,
      },
    ],
  },
  {
    id: "game-loop",
    level: "advanced",
    title: "Game Architecture: The Loop",
    minutes: 12,
    summary: "Input → Update → Draw, sixty times a second. The heartbeat of every game ever made.",
    sections: [
      {
        body: "Professional engines share one shape, and so does yours:",
      },
      {
        code: {
          lang: "js",
          src: `function tick(now) {\n  requestAnimationFrame(tick);   // book next frame\n  var dt = (now - last) / 1000;  // time since last frame\n  applyHeldKeys(dt);             // INPUT\n  applyPhysics(dt);              // UPDATE\n  checkOverlaps();               // UPDATE\n  drawAll();                     // DRAW\n}`,
        },
      },
      {
        list: [
          "**Input** — which keys are held?",
          "**Update** — move objects, resolve gravity, fire events",
          "**Draw** — paint new positions to the screen",
        ],
      },
      {
        body: "Understanding this loop means you understand Unity, Godot and Unreal too — they just add fancier graphics on top.",
      },
    ],
    quiz: [
      {
        q: "What are the three classic phases of a game loop?",
        options: ["Open, Save, Close", "Input, Update, Draw", "HTML, CSS, JS"],
        answer: 1,
      },
    ],
  },
  {
    id: "next-steps",
    level: "advanced",
    title: "Real-World Projects & APIs",
    minutes: 10,
    summary: "Where to go after BlissPlay: real editors, frameworks, and talking to servers.",
    sections: [
      {
        body: "Everything you build here is **real web technology**. Export your game as a `.html` file and it runs anywhere — double-click it, email it, host it on any static server.",
      },
      {
        list: [
          "Level up to **VS Code** — the code you read here works there unchanged",
          "Learn **Canvas API** for thousands of objects instead of hundreds",
          "Explore **fetch()** to load questions or levels from a server (that's an API!)",
          "Study **requestAnimationFrame** deeper — you've already used it",
        ],
      },
      {
        body: "You started with «I don't know how to code». Now open your Code View and prove otherwise. 💜",
      },
    ],
    quiz: [
      {
        q: "Exporting from BlissPlay gives you…",
        options: [
          "A file that only BlissPlay can open",
          "A standard .html file that runs in any browser",
          "A Unity project",
        ],
        answer: 1,
      },
    ],
  },
];

export const LEVEL_META: Record<LessonLevel, { label: string; color: string }> = {
  beginner: { label: "Beginner", color: "#34d399" },
  intermediate: { label: "Intermediate", color: "#fbbf24" },
  advanced: { label: "Advanced", color: "#fb7185" },
};

export function getLesson(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}
