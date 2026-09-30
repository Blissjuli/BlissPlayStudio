import { uid } from "./id";
import type { GameObject, ObjectType, Physics, ProjectDoc, ObjStyle } from "./types";
import { DOC_VERSION } from "./types";
import { makeColorCostume } from "./costumes";

export const DEFAULT_STYLE: ObjStyle = {
  fill: "#7c5cff",
  opacity: 1,
  radius: 12,
  borderWidth: 0,
  borderColor: "#ffffff",
  shadow: false,
  animation: "none",
  text: "",
  fontSize: 24,
  textColor: "#ffffff",
};

const DEFAULT_PHYSICS: Physics = {
  gravity: false,
  speed: 0,
  jumpPower: 0,
  solid: false,
};

interface TypeDefault {
  label: string;
  width: number;
  height: number;
  style?: Partial<ObjStyle>;
  physics?: Partial<Physics>;
}

const TYPE_DEFAULTS: Record<ObjectType, TypeDefault> = {
  player: {
    label: "Player",
    width: 48,
    height: 48,
    style: { fill: "#22d3ee", radius: 14, shadow: true },
    physics: { gravity: true, speed: 220, jumpPower: 520, solid: false },
  },
  enemy: {
    label: "Enemy",
    width: 44,
    height: 44,
    style: { fill: "#fb7185", radius: 50 },
    physics: { speed: 80 },
  },
  platform: {
    label: "Platform",
    width: 200,
    height: 28,
    style: { fill: "#3b3f5c", radius: 8 },
    physics: { solid: true },
  },
  coin: {
    label: "Coin",
    width: 30,
    height: 30,
    style: { fill: "#fbbf24", radius: 50, animation: "pulse", shadow: true },
  },
  text: {
    label: "Text",
    width: 240,
    height: 44,
    style: {
      fill: "transparent",
      radius: 0,
      text: "Hello, BlissPlay!",
      fontSize: 28,
      textColor: "#eef0ff",
    },
  },
  button: {
    label: "Button",
    width: 160,
    height: 48,
    style: {
      fill: "#7c5cff",
      radius: 12,
      text: "Click me",
      fontSize: 18,
      textColor: "#ffffff",
      shadow: true,
    },
  },
  shape: {
    label: "Shape",
    width: 100,
    height: 100,
    style: { fill: "#34d399", radius: 16 },
  },
};

export function createObject(type: ObjectType, x: number, y: number, nameIndex?: number): GameObject {
  const d = TYPE_DEFAULTS[type];
  return {
    id: uid(type),
    name: nameIndex && nameIndex > 1 ? `${d.label} ${nameIndex}` : d.label,
    type,
    x: Math.round(x),
    y: Math.round(y),
    width: d.width,
    height: d.height,
    rotation: 0,
    style: { ...DEFAULT_STYLE, ...(d.style ?? {}) },
    physics: { ...DEFAULT_PHYSICS, ...(d.physics ?? {}) },
    logic: [],
  };
}

export function createProjectDoc(name = "Untitled Game"): ProjectDoc {
  const now = Date.now();
  return {
    version: DOC_VERSION,
    project: {
      id: uid("p"),
      name,
      ownerId: "local",
      createdAt: now,
      updatedAt: now,
    },
    stage: { width: 960, height: 540, background: "#101426" },
    decorations: {
      backdrops: [
        makeColorCostume("Backdrop 1", {
          fill: "#101426",
          radius: 0,
          borderWidth: 0,
          borderColor: "#ffffff",
        }),
      ],
      currentBackdropIndex: 0,
    },
    objects: [],
    variables: { score: 0, health: 3 },
    settings: { snap: 10, grid: true, scriptMode: "rules" },
  };
}

export function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Scratch-style size percent for any object (100 = natural w/h in px). */
export function scaleOf(o: Pick<GameObject, "scale">): number {
  return o.scale ?? 100;
}
