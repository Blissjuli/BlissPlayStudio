// Beginner tutorial — sequential missions checked against live editor state.
// Each completed step awards XP once (persisted by the progress store).

import { scanVarUse } from "./codegen";
import type { ProjectDoc } from "./types";

export interface MissionStep {
  id: string;
  title: string;
  hint: string;
  check: (doc: ProjectDoc) => boolean;
  xp: number;
}

export const MISSION_STEPS: MissionStep[] = [
  {
    id: "m1-player",
    title: "Create Your Player",
    hint: "Open HTML in the left sidebar and drag a Player onto the Game Stage.",
    xp: 20,
    check: (d) => d.objects.some((o) => o.type === "player"),
  },
  {
    id: "m2-color",
    title: "Change the Player's Color",
    hint: "Select the Player, then use Appearance → Color in the right panel.",
    xp: 20,
    check: (d) =>
      d.objects.some((o) => o.type === "player" && o.style.fill.toLowerCase() !== "#22d3ee"),
  },
  {
    id: "m3-move",
    title: "Make the Player Move",
    hint: "In the JS tab, add «Key Pressed → Move» to your Player, then press ▶ Preview.",
    xp: 20,
    check: (d) =>
      d.objects.some(
        (o) =>
          o.type === "player" &&
          o.logic.some(
            (r) =>
              r.event.type === "key" && r.actions.some((a) => a.type === "move")
          )
      ),
  },
  {
    id: "m4-enemy",
    title: "Add an Enemy",
    hint: "Drag an Enemy from the HTML tab somewhere on the stage.",
    xp: 20,
    check: (d) => d.objects.some((o) => o.type === "enemy"),
  },
  {
    id: "m5-collision",
    title: "Create Collision",
    hint: "Give your Player a JS rule like «Collision → Health» so touching the enemy matters.",
    xp: 20,
    check: (d) =>
      d.objects.some((o) =>
        o.logic.some(
          (r) =>
            r.event.type === "collisionWith" &&
            r.actions.length > 0 &&
            r.actions.some((a) => a.type !== "if")
        )
      ),
  },
  {
    id: "m6-score",
    title: "Add a Score",
    hint: "Use «Increase Score» inside any logic rule — try collecting coins!",
    xp: 20,
    check: (d) => scanVarUse(d).score,
  },
];

export function missionProgress(doc: ProjectDoc): boolean[] {
  return MISSION_STEPS.map((s) => s.check(doc));
}
