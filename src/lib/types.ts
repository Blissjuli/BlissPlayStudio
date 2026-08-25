// ─────────────────────────────────────────────────────────────
// BlissPlay Studio — internal project model.
// The editor state is a single serializable document. The code
// generator turns this document into real HTML + CSS + JS with
// no external API involved.
// ─────────────────────────────────────────────────────────────

export const DOC_VERSION = 1;

export type ObjectType =
  | "player"
  | "enemy"
  | "platform"
  | "coin"
  | "text"
  | "button"
  | "shape";

export type AnimationName = "none" | "pulse" | "spin" | "float" | "blink";

export interface ObjStyle {
  fill: string;
  opacity: number; // 0..1
  radius: number; // px corner radius
  borderWidth: number;
  borderColor: string;
  shadow: boolean;
  animation: AnimationName;
  text: string; // for text / button objects
  fontSize: number;
  textColor: string;
}

export interface Physics {
  gravity: boolean; // affected by gravity (platformer mode)
  speed: number; // px/s horizontal speed for key movement
  jumpPower: number; // px/s upward impulse
  solid: boolean; // other actors collide & stand on this
}

export type KeyName = "left" | "right" | "up" | "down" | "space";

export type EventDef =
  | { type: "start" }
  | { type: "key"; key: KeyName }
  | { type: "click" }
  | { type: "collisionWith"; target: ObjectType | "any" }
  | { type: "every"; seconds: number };

export type Cond =
  | { kind: "scoreAtLeast"; n: number }
  | { kind: "healthAtMost"; n: number }
  | { kind: "touching"; target: ObjectType | "any" }
  | { kind: "keyDown"; key: KeyName };

export type SoundName =
  | "beep"
  | "pop"
  | "jump"
  | "collect"
  | "hurt"
  | "win"
  | "lose"
  | "click"
  | "sparkle"
  | "whoosh";

export type ActionDef =
  | { type: "move"; dir: "left" | "right" | "up" | "down"; px: number }
  | { type: "jump"; power: number }
  | { type: "changeScore"; delta: number }
  | { type: "changeHealth"; delta: number }
  | { type: "destroySelf" }
  | { type: "destroyType"; target: ObjectType }
  | { type: "spawn"; objectType: ObjectType }
  | { type: "showMessage"; text: string }
  | { type: "win"; text: string }
  | { type: "gameOver"; text: string }
  | { type: "restart" }
  | { type: "playSound"; sound: SoundName }
  | { type: "if"; condition: Cond; actions: ActionDef[] }
  | { type: "repeat"; times: number; actions: ActionDef[] };

export interface LogicRule {
  id: string;
  enabled: boolean;
  event: EventDef;
  actions: ActionDef[];
}

export interface GameObject {
  id: string;
  name: string;
  type: ObjectType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  style: ObjStyle;
  physics: Physics;
  logic: LogicRule[];
  locked?: boolean;
  hidden?: boolean;
}

export interface ProjectMeta {
  id: string;
  name: string;
  ownerId: string;
  createdAt: number;
  updatedAt: number;
}

export interface ProjectDoc {
  version: number;
  project: ProjectMeta;
  stage: {
    width: number;
    height: number;
    background: string;
  };
  objects: GameObject[];
  variables: {
    score: number;
    health: number;
  };
  settings: {
    snap: number; // grid size in px, 0 disables snapping in editor
    grid: boolean;
  };
}

// ── generated code bundle ────────────────────
export interface CodeBundle {
  html: string;
  css: string;
  js: string;
  fullDocument: string; // standalone .html file combining all three
}

// ── published game (gallery) ────────────────
export interface PublishedGame {
  id: string;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  templateOrigin: string;
  objectCount: number;
  publishedAt: number;
  playCount: number;
  likes: number;
  doc: ProjectDoc;
}
