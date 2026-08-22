// Friendly, beginner-appropriate translation of runtime problems,
// plus pre-flight warnings computed from project state.

import { scanVarUse } from "./codegen";
import type { ProjectDoc } from "./types";

export interface RuntimeIssue {
  level: "error" | "warn" | "info";
  message: string;
  tip?: string;
}

export function friendlyError(raw: string): RuntimeIssue {
  const msg = raw.toLowerCase();
  if (msg.includes("null") || msg.includes("undefined"))
    return {
      level: "error",
      message: "Your game tried to use something that doesn't exist yet.",
      tip: "Check that every rule points to an object that's on the stage. Try pressing Restart.",
    };
  if (msg.includes("permission") || msg.includes("security"))
    return {
      level: "error",
      message: "A part of your game tried to do something the safety sandbox doesn't allow.",
      tip: "Games can only draw and move things inside their own stage.",
    };
  if (msg.includes("syntax"))
    return {
      level: "error",
      message: "BlissPlay wrote some code that isn't quite valid. That's our bug, not yours!",
      tip: "Try undoing your last action (Ctrl+Z) or restarting the preview.",
    };
  return {
    level: "error",
    message: `Your game hit a snag: ${raw}`,
    tip: "Don't worry — games crash all the time while being built. Press Restart and tweak your logic.",
  };
}

/** Smart pre-flight checks shown before/at preview time. */
export function preflightWarnings(doc: ProjectDoc): RuntimeIssue[] {
  const out: RuntimeIssue[] = [];
  const players = doc.objects.filter((o) => o.type === "player");
  const player = players[0];

  if (players.length === 0)
    out.push({
      level: "warn",
      message: "No Player on the stage yet.",
      tip: "Drag a Player from the HTML tab so there's someone to control!",
    });

  if (player) {
    const movement = player.logic.some(
      (r) =>
        r.enabled &&
        ((r.event.type === "key" &&
          r.actions.some((a) => a.type === "move" || a.type === "jump")) ||
          r.actions.some((a) => a.type === "move"))
    );
    if (!movement)
      out.push({
        level: "warn",
        message: "Your Player doesn't have a movement action connected to a key event.",
        tip: "Open JS in the sidebar and add «Key Pressed → Move», then press Restart.",
      });

    if (player.physics.gravity && !doc.objects.some((o) => o.physics.solid))
      out.push({
        level: "info",
        message: "Gravity is ON but there are no solid Platforms.",
        tip: "Your player will fall forever — add a Platform, or turn gravity off for top-down games.",
      });
  }

  const vars = scanVarUse(doc);
  if (vars.score && !doc.objects.some((o) => o.type === "coin"))
    out.push({
      level: "info",
      message: "You have score logic but nothing to collect.",
      tip: "Coins make great score targets — drag one in and connect a Collision rule.",
    });

  return out;
}
