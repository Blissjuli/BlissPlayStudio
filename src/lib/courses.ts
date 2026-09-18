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
  note: string; // friendly "remember this" study note shown before the quiz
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
    note: "Think of HTML as the skeleton of your game. Every object (Player, Platform, Coin) you drag on the stage becomes a real `<div>` box. The `id` is that box's unique name tag, and `class` groups boxes that share a style. HTML alone only says WHAT exists — it doesn't move or color anything.",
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
      {
        q: "What is the `id` attribute on a `<div>` for?",
        options: [
          "It gives the box a unique name so JavaScript can find it",
          "It sets the box's color",
          "It makes the box move",
        ],
        answer: 0,
        explain: "An `id` is a unique name tag. Code uses it to grab that specific element — like calling your character by name.",
      },
      {
        q: "If a `class` groups boxes, which is the shared group name in `<div id=\"player\" class=\"bp-obj\">`?",
        options: ["player", "bp-obj", "div"],
        answer: 1,
        explain: "`bp-obj` is the class — it says 'this is one of the game objects'. `player` is the unique id.",
      },
    ],
  },
  {
    id: "what-is-css",
    level: "beginner",
    title: "What is CSS?",
    minutes: 6,
    summary: "CSS is the skin of your game: colors, sizes, shadows and animations.",
    note: "Remember: HTML builds the boxes, CSS dresses them up. A CSS rule looks like `#player { background: #22d3ee; }` — the `#player` part picks which element to style, and inside the `{}` are the properties. `background` sets color, `left`/`top` place the box in pixels, `width`/`height` set its size.",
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
      {
        q: "In `#player { left: 100px; top: 200px; }`, what do `left` and `top` do?",
        options: [
          "Set the box's size",
          "Place the box at that position in pixels",
          "Set the text inside the box",
        ],
        answer: 1,
        explain: "`left` and `top` are coordinates in pixels (px). They position the box on the stage.",
      },
      {
        q: "What does the `#` in `#player` mean in CSS?",
        options: [
          "It targets an element by its unique id",
          "It targets every element by class",
          "It's a comment",
        ],
        answer: 0,
        explain: "`#` selects by id. A `.` (like `.bp-obj`) selects by class, and `#` selects the one element with that id.",
      },
    ],
  },
  {
    id: "what-is-js",
    level: "beginner",
    title: "What is JavaScript?",
    minutes: 7,
    summary: "JavaScript makes games playable: movement, collisions, score — all logic lives here.",
    note: "Remember the trio: HTML makes the boxes, CSS styles them, and JavaScript is the brain that makes them move and react. Your visual «When → Do» blocks rewrite themselves into real JS like `holdKey(\"right\", function (dt) { player.vx = 220; })`. A *function* is a recipe of steps that runs when called.",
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
      {
        q: "What is a function in JavaScript?",
        options: [
          "A recipe of steps that runs when something calls it",
          "A style applied to a box",
          "A type of HTML element",
        ],
        answer: 0,
        explain: "A function is a reusable recipe. `function (dt) { ... }` runs the steps inside its curly braces when triggered.",
      },
      {
        q: "Which of these tasks needs JavaScript?",
        options: [
          "Turning a sprite's color blue",
          "Making the player slide right when you hold the arrow key",
          "Creating a `<div>` box",
        ],
        answer: 1,
        explain: "Color is CSS, the `<div>` is HTML, but *reaction over time* — like sliding while a key is held — is logic, which needs JavaScript.",
      },
    ],
  },
  {
    id: "objects-events",
    level: "beginner",
    title: "Objects & Events",
    minutes: 8,
    summary: "Games listen. Events say WHEN something happens — rules say WHAT to do about it.",
    note: "Remember the pattern: **When → Do**. The **event** is the \"when\" (a key press, a click, two things touching). The **rule** pairs that event with **actions** (the \"do\"). Almost every interactive program — a game, your phone's keyboard, a website — works this way: listen for an event, then react.",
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
      {
        q: "In the rule «When Space is pressed → Jump», which part is the action?",
        options: ["When Space is pressed", "Jump", "The player sprite"],
        answer: 1,
        explain: "\"Jump\" is the action (the Do). \"When Space is pressed\" is the event (the When).",
      },
      {
        q: "What's the correct order inside a rule?",
        options: [
          "Action first, event second",
          "Event first, then one or more actions",
          "They can be in any order",
        ],
        answer: 1,
        explain: "Every rule is WHEN something happens, THEN do these actions. Event always comes first.",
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
    note: "Remember: your engine runs about 60 tiny steps per second — that's the *game loop*. Each step (a *frame*) it applies **gravity** (adds to `vy`, the up/down speed), then moves objects by speed × time. **Jumping** just sets `vy` to a big negative number (up = negative); gravity pulls you back down. Time is measured as `dt` — how long the last frame took — so movement feels the same on fast or slow computers.",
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
      {
        q: "What does `o.vy += GRAVITY * dt` do?",
        options: [
          "Makes gravity stronger as you jump",
          "Adds gravity's pull to the vertical speed each frame",
          "Stops the object from moving",
        ],
        answer: 1,
        explain: "Every frame the object's vertical velocity `vy` grows by gravity's pull, so falling objects speed up — just like real life.",
      },
      {
        q: "Why can you jump (set `vy` negative) and still land?",
        options: [
          "The loop only runs once",
          "Gravity keeps pulling the object back down until it hits the ground",
          "Sound covers the bug",
        ],
        answer: 1,
        explain: "Jumping throws you up, but gravity pulls you down af every frame — which is what creates the arc of a real jump.",
      },
    ],
  },
  {
    id: "variables-score",
    level: "intermediate",
    title: "Variables: Score & Health",
    minutes: 8,
    summary: "Variables are boxes that remember numbers — like score and health.",
    note: "Remember: a **variable** is a labeled box that holds a value that can change. Your game's score and health live inside the `state` object and update with `+=` (add to) and `-=` (subtract). `state.score += 1` means \"take the current score and add 1 to it\". The HUD on screen re-reads these values to display them.",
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
      {
        q: "Where do your game's score and health live?",
        options: [
          "Inside the `state` object",
          "In separate HTML files",
          "Only in the browser's CSS",
        ],
        answer: 0,
        explain: "Both live in one object called `state`, so the engine can redraw the HUD whenever they change.",
      },
      {
        q: "If health is 3 and an enemy hits you with `state.health -= 1`, what's health now?",
        options: ["2", "4", "3"],
        answer: 0,
        explain: "`-=` subtracts: 3 − 1 = 2. The health value is stored and updated in the variable.",
      },
    ],
  },
  {
    id: "conditions",
    level: "intermediate",
    title: "If / Else Decisions",
    minutes: 9,
    summary: "The If block is a fork in the road: choose different actions based on a question.",
    note: "Remember: `if` asks a yes/no question. If the answer is true, the indented code inside the braces runs. `>=` means \"greater than or equal to\", `<=` means \"less than or equal to\", and `===` means \"exactly equal to\". The condition is the \"question\", the actions inside the `{ }` are the \"then\".",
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
      {
        q: "Which symbol means \"greater than or equal to\"?",
        options: ["=>", ">=", "≈"],
        answer: 1,
        explain: "`>=` means greater-than-or-equal-to. `=>` is an arrow (used in functions), not a comparison.",
      },
      {
        q: "You want a win when score is exactly 10. Which trickles out the action?",
        options: [
          "if (state.score >= 10)",
          "if (state.score === 10)",
          "if (state.score <= 10)",
        ],
        answer: 1,
        explain: "`===` means exactly equal. `score >= 10` would also fire at 11, and `<= 10` fires at 9 too.",
      },
    ],
  },
  {
    id: "collision",
    level: "intermediate",
    title: "Collision Detection",
    minutes: 9,
    summary: "How does the game know two objects are touching? Rectangles overlapping!",
    note: "Remember: every object is treated as a rectangle (an AABB — Axis-Aligned Bounding Box). Two boxes collide when their edges overlap on both the X axis and the Y axis. The engine checks the pairs each frame, but keeps track of which pairs were already touching so a collision event fires **once per touch**, not 60 times a second.",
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
      {
        q: "What two things must overlap for two objects to collide?",
        options: [
          "Their edges on both the X and Y axes",
          "Their colors",
          "Their sounds",
        ],
        answer: 0,
        explain: "A collision needs a horizontal (X) AND vertical (Y) overlap of the boxes' edges.",
      },
      {
        q: "What does AABB stand for?",
        options: [
          "Axis-Aligned Bounding Box",
          "Always-Aligned Big Box",
          "All-Axes Broken Box",
        ],
        answer: 0,
        explain: "AABB = Axis-Aligned Bounding Box — the math trick that treats each sprite as an upright rectangle for fast overlap checks.",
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
    note: "Remember: a **loop** repeats a block of work a set number of times. Your Repeat block compiles into `for (var rep = 0; rep < N; rep++) { … }` — start at 0, keep going while rep < N, add 1 each pass. A **function** is a named, reusable recipe; `spawn()`, `jump()` and `destroy()` are functions you've been calling through blocks this whole time.",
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
      {
        q: "In `for (var rep = 0; rep < 10; rep++)`, what does `rep++` do?",
        options: [
          "Adds 1 to rep after each pass",
          "Stops the loop",
          "Multiplies rep by 10",
        ],
        answer: 0,
        explain: "`rep++` is short for `rep = rep + 1`. It advances the counter to the next pass.",
      },
      {
        q: "Why are `spawn`, `jump` and `destroy` functions?",
        options: [
          "So you can reuse the same recipe without rewriting it",
          "Because they're CSS classes",
          "They force the game to restart",
        ],
        answer: 0,
        explain: "Functions package a recipe once so you can call it by name many times — that's what reuse means.",
      },
    ],
  },
  {
    id: "game-loop",
    level: "advanced",
    title: "Game Architecture: The Loop",
    minutes: 12,
    summary: "Input → Update → Draw, sixty times a second. The heartbeat of every game ever made.",
    note: "Remember the triangle of every game: **Input** (what did the player press?), **Update** (move objects, apply gravity, fire events), **Draw** (paint new positions). Your engine repeats this cycle about 60 times per second along with `requestAnimationFrame`, which books the next frame. Every professional engine — Unity, Godot, Unreal — is this same loop with fancier graphics.",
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
      {
        q: "How many times per second does a typical game loop run?",
        options: ["About 6", "About 60", "About 600"],
        answer: 1,
        explain: "Roughly 60 frames per second (often capped by the display refresh rate) — fast enough to look like smooth motion.",
      },
      {
        q: "What does `requestAnimationFrame(tick)` do?",
        options: [
          "Tells the browser to call `tick` again on the next frame",
          "Stops the game forever",
          "Loads a new level",
        ],
        answer: 0,
        explain: "It schedules the next frame's `tick` call, keeping the loop alive 60 times a second.",
      },
    ],
  },
  {
    id: "next-steps",
    level: "advanced",
    title: "Real-World Projects & APIs",
    minutes: 10,
    summary: "Where to go after BlissPlay: real editors, frameworks, and talking to servers.",
    note: "Remember: your exported game is a **standard .html file** — it runs in any browser, on any static host, with a double-click. The web has a next gear called an **API**: a way for your code to ask a server questions (like loading quiz questions or leaderboard scores) using `fetch()`. Your BlissPlay export already speaks the same language as those tools.",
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
      {
        q: "What is an API?",
        options: [
          "A way for your code to ask a server for data",
          "A type of HTML tag",
          "A color in CSS",
        ],
        answer: 0,
        explain: "An API (Application Programming Interface) is how programs talk to each other — your game can `fetch()` questions or levels from a server.",
      },
      {
        q: "Where can your exported .html game run?",
        options: [
          "Only inside BlissPlay",
          "Anywhere there's a browser — double-click it, email it, host it",
          "Only on phones",
        ],
        answer: 1,
        explain: "It's plain web tech: HTML/CSS/JS in one file. Any browser, any device, any static host can run it.",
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
    note: "Remember: `@keyframes` maps out what happens over time — `0%` is the start state, `100%` is the end. The `animation` property then plugs that keyframe in with a duration (like `1s`), an easing (`ease-in-out` = smooth start/stop) and `infinite` to loop forever. Setting an object's animation in the inspector writes exactly this CSS for you.",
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
      {
        q: "In `@keyframes`, what do `0%` and `100%` represent?",
        options: [
          "The animation's start and end states",
          "The object's score and health",
          "The number of colors",
        ],
        answer: 0,
        explain: "`0%` is the beginning of the cycle and `100%` is the end. `50%` is the middle.",
      },
      {
        q: "What does `ease-in-out` control?",
        options: [
          "Whether the animation loops",
          "How smoothly the motion accelerates and decelerates",
          "The animation's color",
        ],
        answer: 1,
        explain: "Easing is about *timing* — `ease-in-out` gently speeds up and then slows down instead of moving at a constant speed.",
      },
    ],
  },
  {
    id: "dom-manipulation",
    level: "intermediate",
    title: "DOM Manipulation",
    minutes: 10,
    summary: "The DOM is a tree of boxes that JavaScript can read, create and destroy — just like your game objects.",
    note: "Remember: the **DOM** is the live tree of all the elements on the page. With JavaScript you can **read** an element by id (`document.getElementById(\"player\")`), **write** to it (`el.style.left = \"200px\"`), or **delete** it (`el.parentNode.removeChild(el)`). Your engine's `destroy()` action is exactly that last line.",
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
      {
        q: "Which line removes an element from the page?",
        options: [
          "el.style.left = \"200px\"",
          "el.parentNode.removeChild(el)",
          "el.textContent = \"Hero!\"",
        ],
        answer: 1,
        explain: "Removing an element's child removes it from the DOM tree — the object disappears from the screen.",
      },
      {
        q: "In your game, which action is the same as removing an element from the DOM?",
        options: ["Destroy", "Jump", "Play sound"],
        answer: 0,
        explain: "The `destroy()` action deletes the object's element from the DOM, so it vanishes from the game.",
      },
    ],
  },
  {
    id: "arrays-loops",
    level: "intermediate",
    title: "Arrays & For-Loops",
    minutes: 10,
    summary: "Arrays store lists of things. For-loops walk through them one by one — the backbone of game logic.",
    note: "Remember: an **array** is an ordered list, and it's **zero-indexed** — the first item is at position 0. `fruits[0]` is \"apple\", `fruits[1]` is \"banana\". A `for` loop walks the whole list: start at 0, keep going while `i < arr.length`, add 1 each pass. Your engine's collision loop does exactly that across all objects.",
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
      {
        q: "How do you get the number of items in an array?",
        options: ["arr.size", "arr.length", "arr.count"],
        answer: 1,
        explain: "`.length` gives the number of elements, which for-loops compare against in their stop condition.",
      },
      {
        q: "What does this loop do: `for (var i = 0; i < fruits.length; i++)`?",
        options: [
          "Visits every element in the array, one at a time",
          "Deletes the whole array",
          "Sorts the array",
        ],
        answer: 0,
        explain: "It walks the array from index 0 to the last one, running the body once per item — the standard way to process a list.",
      },
    ],
  },
  {
    id: "functions-deep-dive",
    level: "advanced",
    title: "Functions In Depth",
    minutes: 12,
    summary: "Parameters, return values, scope — the building blocks every real program uses.",
    note: "Remember: a **function** takes inputs (**parameters**), does work, and can **return** a result. `hits(a, b)` takes two objects and *returns* a yes/no answer. Variables made inside a function are **local** (they vanish when it ends); variables made outside are **global** (they live for the whole game).",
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
      {
        q: "In `function add(a, b) { return a + b; }`, what are `a` and `b`?",
        options: [
          "The function's parameters (its inputs)",
          "Its return values",
          "Global variables",
        ],
        answer: 0,
        explain: "`a` and `b` are parameters — placeholders for the inputs the caller passes in.",
      },
      {
        q: "A variable declared inside a function is…",
        options: [
          "Local — it disappears when the function ends",
          "Global — it lives forever",
          "Permanent — it can never change",
        ],
        answer: 0,
        explain: "That's **scope**. Local variables are private to the function and are cleaned up when it's done.",
      },
    ],
  },
  {
    id: "events-deep-dive",
    level: "intermediate",
    title: "Events In Depth",
    minutes: 9,
    summary: "keydown, keyup, pointerdown, click — how browsers tell your code what just happened.",
    note: "Remember: pressing a key fires **keydown**, releasing it fires **keyup**. Your engine listens for both. The secret is `e.code` — it names the *physical* key (\"ArrowRight\", \"Space\") and stays the same on every keyboard layout, unlike `e.key`, which can change with the language. `e.preventDefault()` tells the browser \"don't do your default thing\" (like scrolling).",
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
      {
        q: "When you press and release a key, which events fire?",
        options: [
          "keyup then keydown",
          "keydown then keyup",
          "Only click",
        ],
        answer: 1,
        explain: "Press fires `keydown`; release fires `keyup`. Both together let the engine know a key is held versus tapped.",
      },
      {
        q: "What does `e.preventDefault()` do?",
        options: [
          "Stops the browser's default reaction (like scrolling)",
          "Makes the event fire twice",
          "Deletes the element",
        ],
        answer: 0,
        explain: "It says \"browser, don't do your built-in thing\" — for example, so Space doesn't scroll the page while your player jumps.",
      },
    ],
  },
  {
    id: "build-platformer",
    level: "advanced",
    title: "Build a Platformer Step by Step",
    minutes: 20,
    summary: "Everything you've learned, applied: build a complete platformer from scratch.",
    note: "Remember the checklist: (1) a Player with gravity, (2) **Solid** platforms to stand on, (3) move blocks for Left/Right and a `jump` block for Space, (4) a collision rule to collect Coins (+score, play collect sound, destroy the coin), (5) a collision rule for Enemies (−health, hurt sound), and (6) a win condition like «If Score ≥ 3 → Win». If the player falls through things, the platforms aren't solid.",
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
      {
        q: "Which block makes your player move left?",
        options: [
          "When ← pressed → Move left",
          "When game starts → Destroy self",
          "When clicked → Play beep",
        ],
        answer: 0,
        explain: "A key event (When ← pressed) paired with a move-left action is what drives leftward movement.",
      },
      {
        q: "Your player falls through the floor. What's most likely wrong?",
        options: [
          "The platforms have Physics → Solid off",
          "The player is too colorful",
          "The stage background is wrong",
        ],
        answer: 0,
        explain: "Without Solid physics, objects pass straight through — turn Solid on for the platforms.",
      },
    ],
  },
  {
    id: "debugging",
    level: "intermediate",
    title: "Debugging: Finding & Fixing Bugs",
    minutes: 8,
    summary: "Your game doesn't work? Here's how to figure out why — the same process real developers use.",
    note: "Remember the debugging toolkit: (1) **read the Console** for line-numbered errors, (2) **simplify** — remove rules until the problem disappears, (3) **check the basics** (Solid on platforms, the right event, gravity enabled). The most common bugs are forgetting Gravity on the player, making coins Solid, picking the wrong event, or having no platform under the player.",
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
      {
        q: "Which is the BEST way to find a confusing bug?",
        options: [
          "Remove rules one by one until the problem disappears",
          "Keep adding more rules",
          "Change the game's colors",
        ],
        answer: 0,
        explain: "Simplifying isolates the culprit — classic 'divide and conquer'. Then add the block back to see what it breaks.",
      },
      {
        q: "Where do error messages appear?",
        options: [
          "In the Console tab of the editor",
          "Only on the landing page",
          "They never appear",
        ],
        answer: 0,
        explain: "The Console tab shows runtime errors with line numbers — your first stop when something's broken.",
      },
    ],
  },
  {
    id: "performance",
    level: "advanced",
    title: "Game Performance",
    minutes: 10,
    summary: "Why is my game slow? Frame rates, object limits, and optimization tricks.",
    note: "Remember: the engine checks every pair of objects each frame, so more objects means much more work (with 10 objects that's 100 checks; with 50 it's 2,500). Easy wins: keep objects under ~50, `destroy()` objects that leave the screen, spawn enemies gradually with `everySeconds()`, and avoid spawning every frame.",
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
      {
        q: "With 5 objects, about how many pair-checks happen per frame?",
        options: ["25", "5", "500"],
        answer: 0,
        explain: "Every object is checked against every other → 5 × 5 = 25 pair checks. That's why keeping fewer objects keeps things fast.",
      },
      {
        q: "Which is a good way to spawn enemies without slowing the game?",
        options: [
          "Spawn one every frame",
          "Use `everySeconds()` with a reasonable interval",
          "Spawn them all at once",
        ],
        answer: 1,
        explain: "Spawning a few at timed intervals keeps the object count (and the work per frame) low and steady.",
      },
    ],
  },
  {
    id: "real-world-next",
    level: "advanced",
    title: "What to Learn Next",
    minutes: 8,
    summary: "You've mastered the basics. Here's your roadmap for the skills that unlock everything else.",
    note: "Remember your roadmap: **Level 1** move to VS Code and hand-edit exported files → **Level 2** learn the Canvas API for thousands of shapes → **Level 3** try React, Phaser or Three.js → **Level 4** build real projects (portfolio site, to-do app, multiplayer game). Every next step builds directly on the HTML/CSS/JS you already know.",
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
      {
        q: "Which technology lets you draw thousands of shapes smoothly?",
        options: ["CSS backgrounds", "The HTML Canvas API", "Emoji"],
        answer: 1,
        explain: "Canvas draws directly to a pixel grid — ideal when you outgrow hundreds of DOM boxes.",
      },
      {
        q: "What's the best next project after finishing BlissPlay?",
        options: [
          "A personal portfolio site or a to-do app",
          "Nothing — you're done",
          "Only multiplayer MMOs",
        ],
        answer: 0,
        explain: "Small, real, completable projects teach the most. Every one builds confidence and skill.",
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
