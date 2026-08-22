// Starter game templates — each returns a fresh ProjectDoc.
// These are real, playable starting points, not placeholders.

import { createObject, createProjectDoc } from "./defaults";
import { uid } from "./id";
import type {
  ActionDef,
  EventDef,
  GameObject,
  LogicRule,
  ObjectType,
  ProjectDoc,
} from "./types";

export interface TemplateMeta {
  id: string;
  name: string;
  desc: string;
  difficulty: "Beginner" | "Intermediate" | "Advanced";
  minutes: number;
  techs: string[];
  emoji: string;
  build: () => ProjectDoc;
}

function rule(event: EventDef, ...actions: ActionDef[]): LogicRule {
  return { id: uid("r"), enabled: true, event, actions };
}
const key = (k: "left" | "right" | "up" | "down" | "space"): EventDef => ({ type: "key", key: k });
const touch = (t: ObjectType | "any"): EventDef => ({ type: "collisionWith", target: t });

function place(o: GameObject, x: number, y: number): GameObject {
  o.x = x;
  o.y = y;
  return o;
}

export const TEMPLATES: TemplateMeta[] = [
  {
    id: "blank",
    name: "Blank Canvas",
    desc: "Start from an empty stage and build anything you imagine.",
    difficulty: "Beginner",
    minutes: 10,
    techs: ["HTML", "CSS", "JavaScript"],
    emoji: "🧑‍🎨",
    build: () => createProjectDoc("My New Game"),
  },
  {
    id: "platformer",
    name: "Platformer Starter",
    desc: "A jumping hero, solid platforms and collectible coins. The classic first game.",
    difficulty: "Beginner",
    minutes: 20,
    techs: ["Gravity", "Collision", "Score"],
    emoji: "🏃",
    build: () => {
      const doc = createProjectDoc("Coin Jump");
      const ground = place(createObject("platform", 0, 0), 0, 500);
      ground.width = 960;
      const p2 = place(createObject("platform", 0, 0), 240, 400);
      p2.width = 180;
      const p3 = place(createObject("platform", 0, 0), 560, 310);
      p3.width = 160;
      const player = place(createObject("player", 60, 420), 60, 420);
      const c1 = place(createObject("coin", 300, 350), 300, 350);
      const c2 = place(createObject("coin", 380, 350), 380, 350);
      const c3 = place(createObject("coin", 620, 260), 620, 260);
      player.logic = [
        rule(key("left"), { type: "move", dir: "left", px: 220 }),
        rule(key("right"), { type: "move", dir: "right", px: 220 }),
        rule(key("space"), { type: "jump", power: 520 }),
        rule(touch("coin"), { type: "changeScore", delta: 1 }, { type: "destroyType", target: "coin" }),
        rule(
          { type: "start" },
          {
            type: "if",
            condition: { kind: "scoreAtLeast", n: 999 },
            actions: [{ type: "win", text: "Level Complete!" }],
          }
        ),
      ];
      // Win when all coins collected: check on every score change via an 'if'
      c1.logic = [];
      doc.objects.push(ground, p2, p3, player, c1, c2, c3);
      // Replace start rule with a proper win-check that runs every frame:
      player.logic[4] = rule(touch("any"), {
        type: "if",
        condition: { kind: "scoreAtLeast", n: 3 },
        actions: [{ type: "win", text: "You collected them all!" }],
      });
      return doc;
    },
  },
  {
    id: "collector",
    name: "Coin Collector",
    desc: "Fly around a top-down world and grab every coin. No gravity — pure movement.",
    difficulty: "Beginner",
    minutes: 15,
    techs: ["Movement", "Events", "Variables"],
    emoji: "🪙",
    build: () => {
      const doc = createProjectDoc("Coin Collector");
      const player = place(createObject("player", 80, 80), 80, 80);
      player.physics.gravity = false;
      player.style.fill = "#22d3ee";
      const spots: Array<[number, number]> = [
        [700, 90],
        [480, 250],
        [150, 400],
        [800, 430],
        [420, 120],
      ];
      const coins = spots.map(([x, y]) => place(createObject("coin", x, y), x, y));
      player.logic = [
        rule(key("left"), { type: "move", dir: "left", px: 260 }),
        rule(key("right"), { type: "move", dir: "right", px: 260 }),
        rule(key("up"), { type: "move", dir: "up", px: 260 }),
        rule(key("down"), { type: "move", dir: "down", px: 260 }),
        rule(touch("coin"), { type: "changeScore", delta: 1 }, { type: "destroyType", target: "coin" }),
        rule(touch("any"), {
          type: "if",
          condition: { kind: "scoreAtLeast", n: 5 },
          actions: [{ type: "win", text: "All coins collected!" }],
        }),
      ];
      doc.objects.push(player, ...coins);
      return doc;
    },
  },
  {
    id: "falling-stars",
    name: "Space Dodge",
    desc: "Dodge falling asteroids! Enemies spawn from the sky — survive as long as you can.",
    difficulty: "Intermediate",
    minutes: 25,
    techs: ["Spawn", "Timers", "Health"],
    emoji: "🚀",
    build: () => {
      const doc = createProjectDoc("Space Dodge");
      doc.stage.background = "#0b1026";
      const player = place(createObject("player", 450, 450), 450, 450);
      player.physics.gravity = false;
      player.style.fill = "#7c5cff";
      player.name = "Ship";
      player.logic = [
        rule(key("left"), { type: "move", dir: "left", px: 320 }),
        rule(key("right"), { type: "move", dir: "right", px: 320 }),
        rule({ type: "every", seconds: 0.9 }, { type: "spawn", objectType: "enemy" }),
        rule(touch("enemy"), { type: "changeHealth", delta: -1 }, { type: "destroyType", target: "enemy" }),
        rule(touch("any"), {
          type: "if",
          condition: { kind: "healthAtMost", n: 0 },
          actions: [{ type: "gameOver", text: "Your ship was destroyed!" }],
        }),
        rule({ type: "every", seconds: 1 }, { type: "changeScore", delta: 10 }),
      ];
      const protoEnemy = place(createObject("enemy", 100, -40), 100, -40);
      protoEnemy.style.fill = "#fb7185";
      protoEnemy.hidden = false;
      // keep one visible prototype off-screen so spawn() copies its style
      protoEnemy.x = -200;
      doc.variables.health = 3;
      doc.objects.push(player, protoEnemy);
      return doc;
    },
  },
  {
    id: "popper",
    name: "Pop the Shapes",
    desc: "A clicking game for the youngest creators: pop shapes, earn points, reach the goal.",
    difficulty: "Beginner",
    minutes: 12,
    techs: ["Mouse events", "Loops", "Score"],
    emoji: "🎈",
    build: () => {
      const doc = createProjectDoc("Shape Popper");
      doc.stage.background = "#141830";
      const title = place(createObject("text", 280, 30), 280, 30);
      title.style.text = "POP THE SHAPES!";
      title.style.fontSize = 34;
      const colors = ["#f472b6", "#facc15", "#4ade80", "#38bdf8", "#c084fc"];
      const shapes = colors.map((fill, i) => {
        const s = place(createObject("shape", 120 + i * 160, 220), 120 + i * 160, 220);
        s.style.fill = fill;
        s.style.radius = 50;
        s.style.animation = "float";
        s.name = `Balloon ${i + 1}`;
        return s;
      });
      for (let i = 0; i < shapes.length; i++) {
        const acts: ActionDef[] = [
          { type: "changeScore", delta: 1 },
          { type: "showMessage", text: "POP! 🎉" },
          { type: "destroySelf" },
        ];
        if (i === 0)
          acts.push({
            type: "if",
            condition: { kind: "scoreAtLeast", n: 5 },
            actions: [{ type: "win", text: "All popped — you win!" }],
          });
        shapes[i].logic = [rule({ type: "click" }, ...acts)];
      }
      doc.objects.push(title, ...shapes);
      return doc;
    },
  },
  {
    id: "dungeon",
    name: "Top-Down Adventure",
    desc: "Walled rooms, treasure and danger. A base for your own adventure levels.",
    difficulty: "Intermediate",
    minutes: 30,
    techs: ["Movement", "Collision", "Health"],
    emoji: "🗺️",
    build: () => {
      const doc = createProjectDoc("Mini Dungeon");
      const wall = (x: number, y: number, w: number, h: number): GameObject => {
        const p = place(createObject("platform", x, y), x, y);
        p.width = w;
        p.height = h;
        p.style.fill = "#444a66";
        p.name = "Wall";
        return p;
      };
      const player = place(createObject("player", 90, 90), 90, 90);
      player.physics.gravity = false;
      const gem1 = place(createObject("coin", 850, 90), 850, 90);
      gem1.name = "Gem";
      gem1.style.fill = "#22d3ee";
      const gem2 = place(createObject("coin", 850, 440), 850, 440);
      gem2.name = "Gem";
      gem2.style.fill = "#22d3ee";
      const enemy = place(createObject("enemy", 470, 260), 470, 260);
      enemy.name = "Slime";
      player.logic = [
        rule(key("left"), { type: "move", dir: "left", px: 240 }),
        rule(key("right"), { type: "move", dir: "right", px: 240 }),
        rule(key("up"), { type: "move", dir: "up", px: 240 }),
        rule(key("down"), { type: "move", dir: "down", px: 240 }),
        rule(touch("coin"), { type: "changeScore", delta: 1 }, { type: "destroyType", target: "coin" }),
        rule(touch("enemy"), { type: "changeHealth", delta: -1 }),
        rule(touch("any"), {
          type: "if",
          condition: { kind: "scoreAtLeast", n: 2 },
          actions: [{ type: "win", text: "Treasure secured! 🗝️" }],
        }),
      ];
      doc.objects.push(
        wall(0, 0, 960, 24),
        wall(0, 516, 960, 24),
        wall(0, 24, 24, 492),
        wall(936, 24, 24, 492),
        wall(300, 140, 24, 300),
        wall(600, 120, 24, 300),
        player,
        gem1,
        gem2,
        enemy
      );
      return doc;
    },
  },
];

export function getTemplate(id: string): TemplateMeta | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
