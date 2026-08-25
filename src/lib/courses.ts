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

  // ── MORE INTERMEDIATE ────────────────────────────────────────
  {
    id: "css-animations",
    level: "intermediate",
    title: "CSS Animations",
    minutes: 8,
    summary: "Pulse, spin, float, blink — CSS keyframes bring static objects to life.",
    sections: [
      {
        body: "When you set an object's animation to \"Pulse\" in the inspector, BlissPlay generates a CSS `@keyframes` rule and attaches it with the `animation` property.",
      },
      {
        code: {
          lang: "css",
          src: `@keyframes bp-pulse {\n  0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.18); }\n}\n\n#coin {\n  animation: bp-pulse 1s ease-in-out infinite;\n}`,
        },
      },
      {
        body: "`@keyframes` defines what happens at 0% (start) and 100% (end) of the cycle. The `animation` property names the keyframe, sets duration (1s), easing (ease-in-out), and repeats forever (`infinite`).",
      },
      {
        list: [
          "`0%, 100%` — start and end state",
          "`50%` — middle of the animation",
          "`infinite` — loops forever",
          "`ease-in-out` — smooth acceleration and deceleration",
        ],
      },
    ],
    quiz: [
      {
        q: "What does `animation: bp-pulse 1s ease-in-out infinite` mean?",
        options: [
          "Run the pulse animation once for 1 second",
          "Loop the pulse animation every 1 second forever",
          "Stop the animation after 1 second",
        ],
        answer: 1,
      },
    ],
  },
  {
    id: "dom-manipulation",
    level: "intermediate",
    title: "DOM Manipulation",
    minutes: 10,
    summary: "The DOM is a tree of boxes that JavaScript can read, create and destroy — just like your game objects.",
    sections: [
      {
        body: "Every `<div>` on your page is a node in the Document Object Model (DOM). JavaScript can find nodes by id, change their content, or remove them entirely.",
      },
      {
        code: {
          lang: "js",
          src: `var el = document.getElementById("player");\nel.style.left = "200px";    // move right\nel.textContent = "Hero!";    // change text\nel.parentNode.removeChild(el); // remove from page`,
        },
      },
      {
        body: "The `destroy()` action in your blocks does exactly the last line — it removes the element from the DOM so it disappears from the screen.",
      },
    ],
    quiz: [
      {
        q: "What does `document.getElementById(\"player\")` return?",
        options: [
          "The CSS of the player",
          "The HTML element with id \"player\"",
          "A new empty element",
        ],
        answer: 1,
      },
    ],
  },
  {
    id: "arrays-loops",
    level: "intermediate",
    title: "Arrays & For-Loops",
    minutes: 10,
    summary: "Arrays store lists of things. For-loops walk through them one by one — the backbone of game logic.",
    sections: [
      {
        body: "Your engine stores all game objects in an array called `objs`. A for-loop visits every element:",
      },
      {
        code: {
          lang: "js",
          src: `var fruits = ["apple", "banana", "cherry"];\nfor (var i = 0; i < fruits.length; i++) {\n  console.log(fruits[i]);\n}\n// prints: apple, banana, cherry`,
        },
      },
      {
        body: "`fruits[i]` accesses the item at position `i`. Arrays start counting at 0, so the first item is `fruits[0]`.",
      },
      {
        body: "The engine's collision loop does the same thing — it walks through `objs` and checks each pair with the `hits()` function.",
      },
    ],
    quiz: [
      {
        q: "If `var arr = [10, 20, 30]`, what is `arr[1]`?",
        options: ["10", "20", "30"],
        answer: 1,
        explain: "Arrays are zero-indexed: arr[0]=10, arr[1]=20, arr[2]=30.",
      },
    ],
  },
  {
    id: "functions-deep-dive",
    level: "advanced",
    title: "Functions In Depth",
    minutes: 12,
    summary: "Parameters, return values, scope — the building blocks every real program uses.",
    sections: [
      {
        body: "A function is a reusable recipe. It takes **parameters** (inputs), does work, and optionally **returns** a value:",
      },
      {
        code: {
          lang: "js",
          src: `function add(a, b) {\n  return a + b;\n}\nvar result = add(3, 7);  // result is 10`,
        },
      },
      {
        body: "The engine's helper functions follow this pattern. `hits(a, b)` takes two objects and **returns** `true` or `false` — a yes/no answer.",
      },
      {
        code: {
          lang: "js",
          src: `function hits(a, b) {\n  return !a.dead && !b.dead &&\n    a.x < b.x + b.w &&\n    a.x + a.w > b.x &&\n    a.y < b.y + b.h &&\n    a.y + a.h > b.y;\n}`,
        },
      },
      {
        body: "Variables created inside a function are **local** — they vanish when the function ends. Variables outside any function are **global** and live forever.",
      },
    ],
    quiz: [
      {
        q: "What does `return` do in a function?",
        options: [
          "Restarts the function",
          "Sends a value back to whoever called it",
          "Ends the entire program",
        ],
        answer: 1,
      },
    ],
  },
  {
    id: "events-deep-dive",
    level: "intermediate",
    title: "Events In Depth",
    minutes: 9,
    summary: "keydown, keyup, pointerdown, click — how browsers tell your code what just happened.",
    sections: [
      {
        body: "When you press a key, the browser fires a `keydown` event. When you release it, it fires `keyup`. Your engine listens for both:",
      },
      {
        code: {
          lang: "js",
          src: `window.addEventListener("keydown", function (e) {\n  if (e.code === "ArrowRight") {\n    player.vx = 220;\n  }\n});\n\nwindow.addEventListener("keyup", function (e) {\n  if (e.code === "ArrowRight") {\n    player.vx = 0;\n  }\n});`,
        },
      },
      {
        body: "The `e.code` property tells you exactly which key was pressed. `\"ArrowRight\"` is the right arrow. `\"Space\"` is the spacebar. This is more reliable than `e.key` because it doesn't change with keyboard layouts.",
      },
      {
        list: [
          "`e.code` — physical key identity (layout-independent)",
          "`e.key` — the character produced (layout-dependent)",
          "`e.preventDefault()` — tell the browser \"don't do your default thing\"",
        ],
      },
    ],
    quiz: [
      {
        q: "Why does the engine use `e.code` instead of `e.key`?",
        options: [
          "It's shorter to type",
          "It works the same on every keyboard layout",
          "It's the only one browsers support",
        ],
        answer: 1,
      },
    ],
  },
  {
    id: "build-platformer",
    level: "advanced",
    title: "Build a Platformer Step by Step",
    minutes: 20,
    summary: "Everything you've learned, applied: build a complete platformer from scratch.",
    sections: [
      {
        heading: "Step 1: The stage",
        body: "Create a new blank project. Set the stage background to a dark blue (`#0f172a`). Add a Player at the bottom-left and 3 platforms spread across the stage.",
      },
      {
        heading: "Step 2: Movement",
        body: "Select the Player. Add two JS rules: «When Left Arrow → Move Left 220px» and «When Right Arrow → Move Right 220px». Then add «When Space → Jump 520».",
      },
      {
        heading: "Step 3: Coins",
        body: "Add 3 Coins above the platforms. Give the Player a collision rule: «When Player touches Coin → Increase Score + Destroy type Coin». Add «When Player touches Coin → Play Sound: Collect».",
      },
      {
        heading: "Step 4: Enemies",
        body: "Add an Enemy on one platform. Give the Player a collision rule: «When Player touches Enemy → Decrease Health -1». Add «When Player touches Enemy → Play Sound: Hurt».",
      },
      {
        heading: "Step 5: Win condition",
        body: "Add a final rule: «When Game Starts → If Score ≥ 3 → Level Complete: You collected all coins! 🏆» with a «Play Sound: Win» action.",
      },
      {
        heading: "Step 6: Test & export",
        body: "Press Preview to test. If the player falls through platforms, make sure platforms have Physics → Solid enabled. When it works, hit ⬇ Export to download a standalone .html file.",
      },
    ],
    quiz: [
      {
        q: "In a platformer, what does 'Solid' on a platform do?",
        options: [
          "Makes it invisible",
          "Other objects collide with and stand on it",
          "Makes it indestructible",
        ],
        answer: 1,
      },
    ],
  },
  {
    id: "debugging",
    level: "intermediate",
    title: "Debugging: Finding & Fixing Bugs",
    minutes: 8,
    summary: "Your game doesn't work? Here's how to figure out why — the same process real developers use.",
    sections: [
      {
        body: "A **bug** is when your program doesn't do what you expected. Debugging is the detective work of finding out why.",
      },
      {
        list: [
          "**Check the Console tab** — error messages tell you the line number and what went wrong",
          "**Add a Show Message block** — print variable values to the screen to see what's happening",
          "**Simplify** — remove rules one by one until the problem disappears, then add them back",
          "**Check the basics** — is the object on screen? Is the event spelled right?",
        ],
      },
      {
        body: "The most common beginner bugs in BlissPlay are:",
      },
      {
        list: [
          "Forgetting to enable Physics → Gravity on a player that should fall",
          "Setting a coin's Physics → Solid to on (coins should NOT be solid)",
          "Using the wrong event — \"When clicked\" instead of \"When key pressed\"",
          "Not having a platform under the player (they fall forever)",
        ],
      },
    ],
    quiz: [
      {
        q: "Your player falls through all platforms. What's the first thing to check?",
        options: [
          "The player's color",
          "Whether the platforms have Physics → Solid enabled",
          "The stage background color",
        ],
        answer: 1,
      },
    ],
  },
  {
    id: "performance",
    level: "advanced",
    title: "Game Performance",
    minutes: 10,
    summary: "Why is my game slow? Frame rates, object limits, and optimization tricks.",
    sections: [
      {
        body: "Games run at ~60 frames per second. Each frame, the engine checks every object. More objects = more work = slower game.",
      },
      {
        code: {
          lang: "js",
          src: `// This checks ALL pairs — O(n²) complexity\nfor (var i = 0; i < objs.length; i++)\n  for (var j = 0; j < objs.length; j++)\n    if (hits(objs[i], objs[j])) ...`,
        },
      },
      {
        body: "With 10 objects, that's 100 checks per frame. With 50 objects, it's 2,500. That's why simple games with fewer, well-placed objects feel smoother.",
      },
      {
        list: [
          "Keep total object count under 50 for smooth play",
          "Use `destroy()` to remove objects that leave the screen",
          "Spawn enemies gradually, not all at once",
          "Avoid spawning every frame — use `everySeconds()` with a reasonable interval",
        ],
      },
    ],
    quiz: [
      {
        q: "Why does the engine use `destroy()` when objects fall off screen?",
        options: [
          "To save memory and keep collision checks fast",
          "To make the game harder",
          "Because it looks nicer",
        ],
        answer: 0,
      },
    ],
  },
  {
    id: "real-world-next",
    level: "advanced",
    title: "What to Learn Next",
    minutes: 8,
    summary: "You've mastered the basics. Here's your roadmap for the skills that unlock everything else.",
    sections: [
      {
        body: "Everything you've built in BlissPlay is **real web technology**. Here's where to go from here:",
      },
      {
        heading: "Level 1: Text editors",
        body: "Move from BlissPlay's Code View to **VS Code** — a professional code editor. Your exported HTML/CSS/JS files work there unchanged. Start editing them by hand to build confidence.",
      },
      {
        heading: "Level 2: Canvas API",
        body: "The HTML `<canvas>` element lets you draw thousands of shapes, sprites and particles. It's how 2D games like Agar.io and Slither.io work. Search for \"MDN Canvas Tutorial\" to start.",
      },
      {
        heading: "Level 3: Frameworks",
        body: "After you're comfortable with vanilla JS, explore **React** (UI), **Phaser** (2D games) or **Three.js** (3D). Each one builds on the fundamentals you've learned here.",
      },
      {
        heading: "Level 4: Full projects",
        body: "Build a personal portfolio site. Make a to-do app. Create a multiplayer game with **WebSocket**. Every project teaches you something new.",
      },
      {
        body: "The gap between \"I don't know how to code\" and \"I'm a developer\" is smaller than you think. You just closed it. 💜",
      },
    ],
    quiz: [
      {
        q: "What's the recommended first step after BlissPlay?",
        options: [
          "Learn a completely different language like Python",
          "Open exported .html files in VS Code and edit them by hand",
          "Delete everything and start over",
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
