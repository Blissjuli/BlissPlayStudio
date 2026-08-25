// ─────────────────────────────────────────────────────────────
// BlissPlay Code Generator
//
// Pure function: ProjectDoc → real HTML + CSS + JavaScript.
// No external API involved — this is the core of the
// «Visual Action → Real Web Code» learning concept.
//
// The generated JavaScript is plain, readable ES5-style code
// built on a tiny engine (the prelude) so learners can open the
// JS tab and actually understand what their blocks produced.
// ─────────────────────────────────────────────────────────────

import type {
  ActionDef,
  CodeBundle,
  Cond,
  EventDef,
  GameObject,
  LogicRule,
  ProjectDoc,
} from "./types";

const IND = "  "; // two-space indent in generated code

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function jsStr(s: string): string {
  return JSON.stringify(s);
}

export function slugify(name: string): string {
  let s = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  if (!s) s = "obj";
  if (/^[0-9]/.test(s)) s = "o" + s;
  return s;
}

/** Unique, human-readable css-safe ids for every object. */
export function objectSlugs(doc: ProjectDoc): Record<string, string> {
  const used = new Set<string>();
  const out: Record<string, string> = {};
  for (const o of doc.objects) {
    let base = slugify(o.name);
    let id = base;
    let i = 2;
    while (used.has(id)) id = `${base}-${i++}`;
    used.add(id);
    out[o.id] = id;
  }
  return out;
}

// Names the generated engine itself declares — user variables must
// never shadow these.
const RESERVED = new Set([
  "game", "overlay", "state", "keys", "objs", "contacts", "timers",
  "obj", "draw", "hits", "groundBelow", "onStart", "onPress", "holdKey",
  "onClick", "everySeconds", "onOverlap", "moveBy", "jump", "addScore",
  "addHealth", "destroy", "destroyType", "spawn", "say", "endGame",
  "restartGame", "playSound", "last", "HOLDERS", "OVERLAPS", "KEYMAP", "GRAVITY",
  "tick", "spawnedCount", "SPAWN_TPL", "var", "let", "const", "function",
  "if", "else", "for", "while", "return", "new", "true", "false", "null",
  "undefined", "this", "typeof", "window", "document", "Math",
]);

/**
 * Convert a css slug ("coin-2") into a legal, unique JS identifier
 * ("coin2") so generated code reads naturally AND parses.
 */
function jsIdentifier(slug: string, taken: Set<string>): string {
  let base = slug
    .replace(/-([a-z0-9])/g, (_m, c: string) => c.toUpperCase())
    .replace(/[^A-Za-z0-9_$]/g, "");
  if (!base) base = "obj";
  if (/^[0-9]/.test(base)) base = "o" + base;
  if (RESERVED.has(base)) base = base + "_";
  let v = base;
  let i = 2;
  while (taken.has(v)) v = `${base}${i++}`;
  taken.add(v);
  return v;
}

// ── HTML ─────────────────────────────────────────────────────

function genHTML(doc: ProjectDoc, slugs: Record<string, string>): string {
  const L: string[] = [];
  L.push(`<div id="game">`);
  for (const o of doc.objects) {
    if (o.hidden) continue;
    const label =
      o.type === "text" || o.type === "button" ? esc(o.style.text || o.name) : "";
    L.push(`${IND}<!-- ${esc(o.name)} (${o.type}) -->`);
    L.push(
      `${IND}<div id="${slugs[o.id]}" class="bp-obj bp-${o.type}">${label}</div>`
    );
  }
  const needs = scanVarUse(doc);
  if (needs.score || needs.health) {
    L.push(`${IND}<!-- Score & Health heads-up display -->`);
    L.push(`${IND}<div id="hud">`);
    if (needs.score) L.push(`${IND}${IND}<span id="hud-score">Score: ${doc.variables.score}</span>`);
    if (needs.health) L.push(`${IND}${IND}<span id="hud-health">Health: ${doc.variables.health}</span>`);
    L.push(`${IND}</div>`);
  }
  L.push(`${IND}<div id="overlay"></div>`);
  L.push(`</div>`);
  return L.join("\n");
}

// ── CSS ──────────────────────────────────────────────────────

const ANIM_CSS: Record<string, string> = {
  pulse: "@keyframes bp-pulse {\n  0%, 100% { transform: scale(1); }\n  50% { transform: scale(1.18); }\n}",
  spin: "@keyframes bp-spin {\n  from { transform: rotate(0deg); }\n  to { transform: rotate(360deg); }\n}",
  float: "@keyframes bp-float {\n  0%, 100% { transform: translateY(0); }\n  50% { transform: translateY(-14px); }\n}",
  blink: "@keyframes bp-blink {\n  0%, 100% { opacity: 1; }\n  50% { opacity: 0.25; }\n}",
};

const ANIM_RULE: Record<string, string> = {
  pulse: "bp-pulse 1s ease-in-out infinite",
  spin: "bp-spin 2.4s linear infinite",
  float: "bp-float 3s ease-in-out infinite",
  blink: "bp-blink 0.9s steps(1) infinite",
};

function genCSS(doc: ProjectDoc, slugs: Record<string, string>): string {
  const L: string[] = [];
  const animsUsed = new Set<string>();

  L.push(`/* The game stage */`);
  L.push(`#game {`);
  L.push(`${IND}position: relative;`);
  L.push(`${IND}width: ${doc.stage.width}px;`);
  L.push(`${IND}height: ${doc.stage.height}px;`);
  L.push(`${IND}background: ${doc.stage.background};`);
  L.push(`${IND}overflow: hidden;`);
  L.push(`${IND}font-family: system-ui, sans-serif;`);
  L.push(`}`);
  L.push(``);
  L.push(`/* Every object is positioned absolutely */`);
  L.push(`.bp-obj {`);
  L.push(`${IND}position: absolute;`);
  L.push(`${IND}box-sizing: border-box;`);
  L.push(`${IND}user-select: none;`);
  L.push(`}`);
  L.push(``);

  for (const o of doc.objects) {
    if (o.hidden) continue;
    const s = o.style;
    const sel = `#${slugs[o.id]}`;
    L.push(`/* ${o.name} */`);
    L.push(`${sel} {`);
    L.push(`${IND}left: ${Math.round(o.x)}px;`);
    L.push(`${IND}top: ${Math.round(o.y)}px;`);
    L.push(`${IND}width: ${Math.round(o.width)}px;`);
    L.push(`${IND}height: ${Math.round(o.height)}px;`);
    if (s.fill === "transparent") L.push(`${IND}background: transparent;`);
    else L.push(`${IND}background: ${s.fill};`);
    if (s.radius > 0) L.push(`${IND}border-radius: ${s.radius}px;`);
    if (s.borderWidth > 0) L.push(`${IND}border: ${s.borderWidth}px solid ${s.borderColor};`);
    if (s.shadow) L.push(`${IND}box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45);`);
    L.push(`${IND}opacity: ${Number(s.opacity.toFixed(2))};`);
    if (o.rotation !== 0) L.push(`${IND}transform: rotate(${o.rotation}deg);`);
    if (o.type === "text" || o.type === "button") {
      L.push(`${IND}display: flex;`);
      L.push(`${IND}align-items: center;`);
      L.push(`${IND}justify-content: center;`);
      L.push(`${IND}color: ${s.textColor};`);
      L.push(`${IND}font-size: ${s.fontSize}px;`);
      L.push(`${IND}font-weight: 700;`);
      L.push(`${IND}white-space: nowrap;`);
    }
    if (o.type === "button") L.push(`${IND}cursor: pointer;`);
    if (s.animation !== "none") {
      animsUsed.add(s.animation);
      L.push(`${IND}animation: ${ANIM_RULE[s.animation]};`);
    }
    L.push(`}`);
    L.push(``);
  }

  const needs = scanVarUse(doc);
  if (needs.score || needs.health) {
    L.push(`#hud {`);
    L.push(`${IND}position: absolute;`);
    L.push(`${IND}top: 12px;`);
    L.push(`${IND}left: 14px;`);
    L.push(`${IND}display: flex;`);
    L.push(`${IND}gap: 14px;`);
    L.push(`${IND}color: #fff;`);
    L.push(`${IND}font-weight: 800;`);
    L.push(`${IND}font-size: 18px;`);
    L.push(`${IND}text-shadow: 0 2px 6px rgba(0, 0, 0, 0.6);`);
    L.push(`${IND}z-index: 20;`);
    L.push(`}`);
    L.push(``);
  }
  L.push(`#overlay {`);
  L.push(`${IND}position: absolute;`);
  L.push(`${IND}inset: 0;`);
  L.push(`${IND}display: none;`);
  L.push(`${IND}align-items: center;`);
  L.push(`${IND}justify-content: center;`);
  L.push(`${IND}flex-direction: column;`);
  L.push(`${IND}gap: 12px;`);
  L.push(`${IND}background: rgba(7, 7, 15, 0.72);`);
  L.push(`${IND}color: #fff;`);
  L.push(`${IND}font-size: 34px;`);
  L.push(`${IND}font-weight: 900;`);
  L.push(`${IND}text-align: center;`);
  L.push(`${IND}padding: 30px;`);
  L.push(`${IND}z-index: 30;`);
  L.push(`}`);
  L.push(``);
  for (const a of animsUsed) {
    L.push(ANIM_CSS[a]);
    L.push(``);
  }
  return L.join("\n").trimEnd();
}

// ── variable usage scan ──────────────────────────────────────

interface VarUse {
  score: boolean;
  health: boolean;
}

function condUsesVars(c: Cond, u: VarUse): void {
  if (c.kind === "scoreAtLeast") u.score = true;
  if (c.kind === "healthAtMost") u.health = true;
}

function actionUsesVars(a: ActionDef, u: VarUse): void {
  switch (a.type) {
    case "changeScore":
      u.score = true;
      break;
    case "changeHealth":
      u.health = true;
      break;
    case "if":
      condUsesVars(a.condition, u);
      a.actions.forEach((x) => actionUsesVars(x, u));
      break;
    case "repeat":
      a.actions.forEach((x) => actionUsesVars(x, u));
      break;
    default:
      break;
  }
}

export function scanVarUse(doc: ProjectDoc): VarUse {
  const u: VarUse = { score: false, health: false };
  for (const o of doc.objects)
    for (const r of o.logic)
      for (const a of r.actions) actionUsesVars(a, u);
  return u;
}

// ── JavaScript ───────────────────────────────────────────────

const ENGINE_PRELUDE = `"use strict";
/* ── Tiny BlissPlay game engine ─────────────────────────────
   These helper functions power your blocks. Read them to see
   how real games work: a loop, positions, speeds and events. */
var game = document.getElementById("game");
var overlay = document.getElementById("overlay");
var state = { running: true, paused: false, score: __SCORE__, health: __HEALTH__ };
var keys = {};
var objs = [];            // every moving object: { el, x, y, w, h, vx, vy, grav, dead, type, solid }
var contacts = {};        // active touch pairs (so events fire once per touch)
var timers = [];

window.onerror = function (msg) {
  try { parent.postMessage({ __bliss: "error", message: String(msg) }, "*"); } catch (e) {}
};
window.addEventListener("message", function (e) {
  var d = e.data || {};
  if (d.__blissCmd === "pause") state.paused = true;
  if (d.__blissCmd === "resume") state.paused = false;
});

function obj(id, opts) {
  var el = document.getElementById(id);
  var o = {
    el: el, x: el.offsetLeft, y: el.offsetTop,
    w: el.offsetWidth, h: el.offsetHeight,
    vx: 0, vy: 0, grav: !!opts.grav, solid: !!opts.solid,
    type: opts.type || "", dead: false
  };
  objs.push(o);
  return o;
}
function draw(o) {
  o.el.style.left = o.x + "px";
  o.el.style.top = o.y + "px";
}
function hits(a, b) {
  return !a.dead && !b.dead &&
    a.x < b.x + b.w && a.x + a.w > b.x &&
    a.y < b.y + b.h && a.y + a.h > b.y;
}
function groundBelow(o) {           // is something solid right under o?
  for (var i = 0; i < objs.length; i++) {
    var s = objs[i];
    if (s !== o && s.solid && !s.dead &&
        o.x + o.w > s.x && o.x < s.x + s.w &&
        Math.abs((o.y + o.h) - s.y) <= 3) return true;
  }
  return false;
}

/* ── Events ── */
function onStart(fn) { fn(); }
function onPress(keyName, fn) {
  var code = KEYMAP[keyName] || keyName;
  window.addEventListener("keydown", function (e) {
    if (e.code === code && !keys[code]) { keys[code] = true; if (!state.paused) fn(); }
  });
  window.addEventListener("keyup", function (e) { if (e.code === code) keys[code] = false; });
}
function holdKey(keyName, fn) {
  var code = KEYMAP[keyName] || keyName;
  window.addEventListener("keydown", function (e) {
    if (e.code === code) { keys[code] = true; e.preventDefault(); }
  });
  window.addEventListener("keyup", function (e) { if (e.code === code) keys[code] = false; });
  HOLDERS.push({ code: code, fn: fn });
}
function onClick(o, fn) { o.el.addEventListener("pointerdown", function () { if (!state.paused) fn(); }); }
function everySeconds(sec, fn) {
  var t = setInterval(function () { if (state.running && !state.paused) fn(); }, sec * 1000);
  timers.push(t);
}
function onOverlap(a, matchType, fn) {
  OVERLAPS.push({ a: a, type: matchType, fn: fn });
}

/* ── Actions ── */
function moveBy(o, dx, dy) { o.x += dx; o.y += dy; draw(o); }
function jump(o, power) { if (groundBelow(o)) { o.vy = -power; } }
function addScore(n) {
  state.score += n;
  var el = document.getElementById("hud-score");
  if (el) el.textContent = "Score: " + state.score;
}
function addHealth(n) {
  state.health = Math.max(0, state.health + n);
  var el = document.getElementById("hud-health");
  if (el) el.textContent = "Health: " + state.health;
}
function destroy(o) {
  if (o.dead) return;
  o.dead = true;
  if (o.el && o.el.parentNode) o.el.parentNode.removeChild(o.el);
}
function destroyType(typeName) {
  objs.slice().forEach(function (o) { if (o.type === typeName) destroy(o); });
}
var spawnedCount = 0;
function spawn(typeName) {
  var tpl = SPAWN_TPL[typeName];
  if (!tpl) return null;
  var el = document.createElement("div");
  el.id = "spawned-" + (++spawnedCount);
  el.className = "bp-obj bp-" + typeName;
  el.style.cssText = tpl.css;
  game.appendChild(el);
  var o = obj(el.id, { grav: true, type: typeName });
  o.x = 40 + Math.random() * Math.max(1, game.clientWidth - 120);
  o.y = -60;
  draw(o);
  return o;
}
function say(text) {
  overlay.style.display = "flex";
  overlay.innerHTML = "<div>" + text + "</div>";
  setTimeout(function () { if (state.running) { overlay.style.display = "none"; } }, 1600);
}
function endGame(won, text) {
  state.running = false;
  overlay.style.display = "flex";
  overlay.innerHTML =
    "<div style=\\"font-size:44px\\">" + (won ? "\\uD83C\\uDFC6" : "\\uD83D\\uDC80") + "</div>" +
    "<div>" + text + "</div>" +
    "<div style=\\"font-size:16px;font-weight:600;opacity:.75\\">Press Restart to play again</div>";
}
function restartGame() {
  try { location.reload(); }
  catch (e) { try { parent.postMessage({ __bliss: "error", message: "Press the Restart button above the game." }, "*"); } catch (e2) {} }
}
/* ── Sound (Web Audio API synthesis) ── */
var _audioCtx = null;
function getAudioCtx() { if (!_audioCtx) _audioCtx = new (window.AudioContext || window.webkitAudioContext)(); return _audioCtx; }
function playSound(name) {
  var ctx = getAudioCtx();
  var osc = ctx.createOscillator();
  var gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  var t = ctx.currentTime;
  switch (name) {
    case "beep": osc.type="square"; osc.frequency.setValueAtTime(440,t); gain.gain.setValueAtTime(0.15,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.15); osc.start(t); osc.stop(t+0.15); break;
    case "pop": osc.type="sine"; osc.frequency.setValueAtTime(600,t); osc.frequency.exponentialRampToValueAtTime(200,t+0.1); gain.gain.setValueAtTime(0.2,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.1); osc.start(t); osc.stop(t+0.1); break;
    case "jump": osc.type="sine"; osc.frequency.setValueAtTime(300,t); osc.frequency.exponentialRampToValueAtTime(900,t+0.15); gain.gain.setValueAtTime(0.15,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.15); osc.start(t); osc.stop(t+0.15); break;
    case "collect": osc.type="sine"; osc.frequency.setValueAtTime(523,t); osc.frequency.setValueAtTime(659,t+0.08); osc.frequency.setValueAtTime(784,t+0.16); gain.gain.setValueAtTime(0.18,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.24); osc.start(t); osc.stop(t+0.24); break;
    case "hurt": osc.type="sawtooth"; osc.frequency.setValueAtTime(200,t); osc.frequency.exponentialRampToValueAtTime(80,t+0.25); gain.gain.setValueAtTime(0.15,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.25); osc.start(t); osc.stop(t+0.25); break;
    case "win": osc.type="sine"; osc.frequency.setValueAtTime(523,t); osc.frequency.setValueAtTime(659,t+0.12); osc.frequency.setValueAtTime(784,t+0.24); osc.frequency.setValueAtTime(1047,t+0.36); gain.gain.setValueAtTime(0.2,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.5); osc.start(t); osc.stop(t+0.5); break;
    case "lose": osc.type="sawtooth"; osc.frequency.setValueAtTime(400,t); osc.frequency.exponentialRampToValueAtTime(100,t+0.5); gain.gain.setValueAtTime(0.15,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.5); osc.start(t); osc.stop(t+0.5); break;
    case "click": osc.type="square"; osc.frequency.setValueAtTime(800,t); gain.gain.setValueAtTime(0.1,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.05); osc.start(t); osc.stop(t+0.05); break;
    case "sparkle": osc.type="sine"; osc.frequency.setValueAtTime(1200,t); osc.frequency.setValueAtTime(1600,t+0.05); osc.frequency.setValueAtTime(2000,t+0.1); gain.gain.setValueAtTime(0.1,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.15); osc.start(t); osc.stop(t+0.15); break;
    case "whoosh": osc.type="sawtooth"; osc.frequency.setValueAtTime(100,t); osc.frequency.exponentialRampToValueAtTime(2000,t+0.2); gain.gain.setValueAtTime(0.12,t); gain.gain.exponentialRampToValueAtTime(0.001,t+0.2); osc.start(t); osc.stop(t+0.2); break;
  }
}
/* ── Main loop ── */
var last = 0;
var HOLDERS = [];   // {code, fn(dt)} called every frame while key held
var OVERLAPS = [];  // {a, type, fn(b)}
var KEYMAP = {
  left: "ArrowLeft", right: "ArrowRight", up: "ArrowUp",
  down: "ArrowDown", space: "Space"
};
var GRAVITY = 1500;

function tick(now) {
  requestAnimationFrame(tick);
  var dt = Math.min(0.05, (now - last) / 1000 || 0);
  last = now;
  if (!state.running || state.paused) return;

  // key-hold movement
  for (var h = 0; h < HOLDERS.length; h++)
    if (keys[HOLDERS[h].code]) HOLDERS[h].fn(dt);

  // physics: gravity + solid collisions
  for (var i = 0; i < objs.length; i++) {
    var o = objs[i];
    if (o.dead) continue;
    if (o.grav) {
      o.vy += GRAVITY * dt;
      o.y += o.vy * dt;
      for (var j = 0; j < objs.length; j++) {
        var s = objs[j];
        if (s.solid && !s.dead && hits(o, s)) {
          if (o.vy > 0 && o.y + o.h - s.y < 26) { o.y = s.y - o.h; o.vy = 0; }
          else if (o.vy < 0) { o.y = s.y + s.h; o.vy = 0; }
        }
      }
      if (o.y > game.clientHeight + 120) destroy(o);   // fell off the world
    }
    o.x += o.vx * dt;
    o.vx = 0;                                          // held keys re-set it each frame
    draw(o);
  }

  // overlap events
  for (var k = 0; k < OVERLAPS.length; k++) {
    var ov = OVERLAPS[k];
    for (var m = 0; m < objs.length; m++) {
      var b = objs[m];
      if (ov.type !== "any" && b.type !== ov.type) continue;
      if (b === ov.a) continue;
      var pair = ov.a.el.id + "|" + b.el.id;
      if (hits(ov.a, b)) {
        if (!contacts[pair]) { contacts[pair] = true; ov.fn(b); }
      } else contacts[pair] = false;
    }
  }
}
requestAnimationFrame(tick);
`;

function eventComment(ev: EventDef, objName: string): string {
  switch (ev.type) {
    case "start":
      return `When the game starts`;
    case "key":
      return `When the ${ev.key === "space" ? "Space" : ev.key.charAt(0).toUpperCase() + ev.key.slice(1)} key is pressed (${objName})`;
    case "click":
      return `When ${objName} is clicked`;
    case "collisionWith":
      return `When ${objName} touches ${ev.target === "any" ? "anything" : "a " + ev.target}`;
    case "every":
      return `Every ${ev.seconds} seconds`;
  }
}

function condCode(c: Cond, self: string): string {
  switch (c.kind) {
    case "scoreAtLeast":
      return `state.score >= ${c.n}`;
    case "healthAtMost":
      return `state.health <= ${c.n}`;
    case "touching":
      return c.target === "any"
        ? `objs.some(function (b) { return b !== ${self} && !b.dead && hits(${self}, b); })`
        : `objs.some(function (b) { return b !== ${self} && !b.dead && b.type === ${jsStr(c.target)} && hits(${self}, b); })`;
    case "keyDown":
      return `!!keys[KEYMAP.${c.key}]`;
  }
}

/** Compile one action into generated JS source lines. */
function actionLines(a: ActionDef, ctx: { self: string }, indent: string): string[] {
  switch (a.type) {
    case "move": {
      const dx = a.dir === "left" ? -a.px : a.dir === "right" ? a.px : 0;
      const dy = a.dir === "up" ? -a.px : a.dir === "down" ? a.px : 0;
      return [`${indent}moveBy(${ctx.self}, ${dx}, ${dy});`];
    }
    case "jump":
      return [`${indent}jump(${ctx.self}, ${a.power});`];
    case "changeScore":
      return [`${indent}addScore(${a.delta});`];
    case "changeHealth":
      return [`${indent}addHealth(${a.delta});`];
    case "destroySelf":
      return [`${indent}destroy(${ctx.self});`];
    case "destroyType":
      return [`${indent}destroyType(${jsStr(a.target)});`];
    case "spawn":
      return [`${indent}spawn(${jsStr(a.objectType)});`];
    case "showMessage":
      return [`${indent}say(${jsStr(esc(a.text))});`];
    case "win":
      return [`${indent}endGame(true, ${jsStr(esc(a.text))});`];
    case "gameOver":
      return [`${indent}endGame(false, ${jsStr(esc(a.text))});`];
    case "restart":
      return [`${indent}restartGame();`];
    case "playSound":
      return [`${indent}playSound(${jsStr(a.sound)});`];
    case "if":
      return [
        `${indent}if (${condCode(a.condition, ctx.self)}) {`,
        ...a.actions.flatMap((x) => actionLines(x, ctx, indent + IND)),
        `${indent}}`,
      ];
    case "repeat": {
      const n = Math.max(1, Math.min(50, a.times));
      return [
        `${indent}for (var rep = 0; rep < ${n}; rep++) {`,
        ...a.actions.flatMap((x) => actionLines(x, ctx, indent + IND)),
        `${indent}}`,
      ];
    }
  }
}

function ruleCode(rule: LogicRule, o: GameObject, slug: string): string[] {
  const self = slug;
  const ctx = { self };
  const head = `/* ${o.name}: ${eventComment(rule.event, o.name)} */`;
  switch (rule.event.type) {
    case "start":
      return [
        head,
        `onStart(function () {`,
        ...rule.actions.flatMap((a) => actionLines(a, ctx, IND)),
        `});`,
      ];
    case "key": {
      // Movement under key events uses smooth velocity-based motion.
      const moveActions = rule.actions.filter((a) => a.type === "move");
      const otherActions = rule.actions.filter((a) => a.type !== "move");
      const out: string[] = [];
      for (const a of moveActions) {
        if (a.type !== "move") continue;
        const dir = a.dir === "left" || a.dir === "up" ? -1 : 1;
        const axis = a.dir === "left" || a.dir === "right" ? "vx" : "vy";
        out.push(
          head,
          `holdKey(${jsStr(rule.event.key)}, function (dt) {`,
          `${IND}${self}.${axis} = ${(dir * (a.px || 220)).toFixed(0)}; /* px per second */`,
          `});`
        );
      }
      if (otherActions.length) {
        out.push(
          head,
          `onPress(${jsStr(rule.event.key)}, function () {`,
          ...otherActions.flatMap((a) => actionLines(a, ctx, IND)),
          `});`
        );
      }
      return out.length ? out : [head, `/* empty rule */`];
    }
    case "click":
      return [
        head,
        `onClick(${self}, function () {`,
        ...rule.actions.flatMap((a) => actionLines(a, ctx, IND)),
        `});`,
      ];
    case "collisionWith":
      return [
        head,
        `onOverlap(${self}, ${jsStr(rule.event.target)}, function () {`,
        ...rule.actions.flatMap((a) => actionLines(a, ctx, IND)),
        `});`,
      ];
    case "every":
      return [
        head,
        `everySeconds(${rule.event.seconds}, function () {`,
        ...rule.actions.flatMap((a) => actionLines(a, ctx, IND)),
        `});`,
      ];
  }
}

function genJS(doc: ProjectDoc, slugs: Record<string, string>): string {
  const L: string[] = [];
  // JS identifiers are separate from CSS ids (slugs) — "coin-2"
  // is a valid id but not a valid variable name.
  const taken = new Set<string>();
  const idents: Record<string, string> = {};
  for (const o of doc.objects) idents[o.id] = jsIdentifier(slugs[o.id], taken);
  L.push(`"use strict";`);
  L.push(`/* ═══ ${doc.project.name} — generated by BlissPlay Studio ═══ */`);
  L.push(``);
  // Engine prelude with starting values injected.
  const prelude = ENGINE_PRELUDE.replace("__SCORE__", String(doc.variables.score))
    .replace("__HEALTH__", String(doc.variables.health));
  L.push(prelude);
  L.push(``);
  L.push(`/* ═══ Your game (generated from your blocks!) ═══ */`);
  L.push(``);
  L.push(`state.score = ${doc.variables.score};`);
  L.push(`state.health = ${doc.variables.health};`);
  L.push(``);
  // Spawn templates: css snippets per type so spawn() can rebuild them.
  const spawnTypes = new Set<string>();
  for (const o of doc.objects)
    walkActions(o.logic, (a) => {
      if (a.type === "spawn") spawnTypes.add(a.objectType);
    });
  if (spawnTypes.size) {
    L.push(`var SPAWN_TPL = {`);
    for (const t of Array.from(spawnTypes)) {
      const proto = doc.objects.find((o) => o.type === t);
      const css = proto
        ? `width:${proto.width}px;height:${proto.height}px;background:${proto.style.fill};border-radius:${proto.style.radius}px;left:0;top:0;position:absolute;`
        : `width:36px;height:36px;background:#fb7185;border-radius:50%;position:absolute;`;
      L.push(`${IND}${t}: { css: ${jsStr(css)} },`);
    }
    L.push(`};`);
    L.push(``);
  }
  // Register EVERY visible object so physics & collisions see it,
  // even objects that have no logic of their own.
  for (const o of doc.objects) {
    if (o.hidden) continue;
    L.push(
      `var ${idents[o.id]} = obj(${JSON.stringify(slugs[o.id])}, { grav: ${o.physics.gravity}, solid: ${o.physics.solid}, type: ${JSON.stringify(o.type)} });`
    );
  }
  L.push(``);
  for (const o of doc.objects) {
    const active = o.logic.filter((r) => r.enabled && r.actions.length);
    if (!active.length) continue;
    L.push(`/* ── ${o.name}: rules ── */`);
    for (const r of active) L.push(...ruleCode(r, o, idents[o.id]), ``);
  }
  return L.join("\n");
}

function walkActions(rules: LogicRule[], fn: (a: ActionDef) => void): void {
  const walk = (list: ActionDef[]): void => {
    for (const a of list) {
      fn(a);
      if (a.type === "if" || a.type === "repeat") walk(a.actions);
    }
  };
  for (const r of rules) walk(r.actions);
}

// ── Full document ────────────────────────────────────────────

export function generateFullDocument(doc: ProjectDoc): string {
  const bundle = generateCode(doc);
  return bundle.fullDocument;
}

export function generateCode(doc: ProjectDoc): CodeBundle {
  const slugs = objectSlugs(doc);
  const html = genHTML(doc, slugs);
  const css = genCSS(doc, slugs);
  const js = genJS(doc, slugs);
  const fullDocument = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(doc.project.name)}</title>
<style>
${css
  .split("\n")
  .map((l) => (l ? IND + l : l))
  .join("\n")}
</style>
</head>
<body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#07070f;">
${html
  .split("\n")
  .map((l) => (l ? IND + l : l))
  .join("\n")}
<script>
${js
  .split("\n")
  .map((l) => (l ? IND + l : l))
  .join("\n")}
</script>
</body>
</html>`;
  return { html, css, js, fullDocument };
}
