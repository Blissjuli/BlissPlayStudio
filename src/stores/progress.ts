"use client";

// ─────────────────────────────────────────────────────────────
// Progress / gamification store — XP, levels, badges, streaks.
// Persisted to localStorage; mirrored into the Firestore user
// doc when cloud mode is active (best-effort).
// ─────────────────────────────────────────────────────────────

import { create } from "zustand";

const KEY = "bliss.progress.v1";

export interface Badge {
  id: string;
  name: string;
  desc: string;
  emoji: string;
}

export const BADGES: Badge[] = [
  { id: "first-game", name: "First Game", desc: "Created your very first game", emoji: "🏅" },
  { id: "first-logic", name: "First JavaScript Logic", desc: "Added your first When → Do rule", emoji: "⚡" },
  { id: "collision-master", name: "Collision Master", desc: "Created a collision rule", emoji: "💥" },
  { id: "game-creator", name: "Game Creator", desc: "Built 3 games", emoji: "🎮" },
  { id: "ten-games", name: "10 Games Built", desc: "Built ten whole games!", emoji: "🏆" },
  { id: "lesson-learner", name: "Curious Mind", desc: "Completed your first lesson", emoji: "📚" },
  { id: "scholar", name: "Scholar", desc: "Completed 5 lessons", emoji: "🎓" },
  { id: "player", name: "Playtester", desc: "Previewed a game for the first time", emoji: "▶️" },
];

interface ProgressState {
  xp: number;
  counters: Record<string, number>;
  badges: string[];
  lessonsDone: string[];
  missionDone: string[];
  activityDates: string[]; // ISO days with any activity (for streaks)
  lastEvent: { kind: string; label: string; at: number } | null;

  addXP: (amount: number, reason: string) => void;
  record: (event: string, meta?: { lessons?: string[] }) => void;
  completeLesson: (lessonId: string) => void;
  completeMissionStep: (stepId: string, xp: number) => void;
  touchActivity: () => void;
  hydrate: () => void;
}

function persist(s: ProgressState): void {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        xp: s.xp,
        counters: s.counters,
        badges: s.badges,
        lessonsDone: s.lessonsDone,
        missionDone: s.missionDone,
        activityDates: s.activityDates.slice(-90),
      })
    );
  } catch {}
}

function load(): Partial<ProgressState> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}");
  } catch {
    return {};
  }
}

/** Level curve: level n needs n²·50 XP total. Level 2 @200, L3 @450 … */
export function levelFor(xp: number): number {
  return Math.max(1, Math.floor(Math.sqrt(xp / 50)) + 1);
}
export function levelFloor(level: number): number {
  return Math.pow(level - 1, 2) * 50;
}

function evaluateBadges(s: ProgressState): string[] {
  const c = s.counters;
  const earned: string[] = [];
  if ((c.gamesCreated ?? 0) >= 1) earned.push("first-game");
  if ((c.gamesCreated ?? 0) >= 3) earned.push("game-creator");
  if ((c.gamesCreated ?? 0) >= 10) earned.push("ten-games");
  if ((c.logicRules ?? 0) >= 1) earned.push("first-logic");
  if ((c.collisionRules ?? 0) >= 1) earned.push("collision-master");
  if ((c.previews ?? 0) >= 1) earned.push("player");
  if (s.lessonsDone.length >= 1) earned.push("lesson-learner");
  if (s.lessonsDone.length >= 5) earned.push("scholar");
  const fresh = earned.filter((b) => !s.badges.includes(b));
  return fresh;
}

function dayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export const useProgress = create<ProgressState>((set, get) => ({
  xp: 0,
  counters: {},
  badges: [],
  lessonsDone: [],
  missionDone: [],
  activityDates: [],
  lastEvent: null,

  hydrate: () => {
    const saved = load();
    set({ ...saved, lastEvent: null });
  },

  addXP: (amount, reason) => {
    set((s) => ({ xp: s.xp + amount, lastEvent: { kind: "xp", label: reason, at: Date.now() } }));
    persist(get());
    get().touchActivity();
  },

  /** Record product events that may unlock badges. */
  record: (event) => {
    set((s) => ({
      counters: { ...s.counters, [event]: (s.counters[event] ?? 0) + 1 },
      lastEvent: null,
    }));
    const fresh = evaluateBadges(get());
    if (fresh.length)
      set((s) => ({
        badges: [...s.badges, ...fresh],
        lastEvent: {
          kind: "badge",
          label: `Badge unlocked: ${BADGES.find((b) => b.id === fresh[0])?.name ?? fresh[0]}!`,
          at: Date.now(),
        },
      }));
    persist(get());
  },

  completeLesson: (lessonId) => {
    const s = get();
    if (s.lessonsDone.includes(lessonId)) return;
    set({
      lessonsDone: [...s.lessonsDone, lessonId],
      xp: s.xp + 30,
      counters: { ...s.counters, lessonsCompleted: (s.counters.lessonsCompleted ?? 0) + 1 },
    });
    // badge check (may raise a badge toast)
    const fresh = evaluateBadges(get());
    if (fresh.length)
      set((st) => ({
        badges: [...st.badges, ...fresh],
        lastEvent: {
          kind: "badge",
          label: `Badge unlocked: ${BADGES.find((b) => b.id === fresh[0])?.name ?? fresh[0]}!`,
          at: Date.now(),
        },
      }));
    else
      set({ lastEvent: { kind: "xp", label: "Lesson complete! +30 XP", at: Date.now() } });
    persist(get());
    get().touchActivity();
  },

  completeMissionStep: (stepId, xp) => {
    const s = get();
    if (s.missionDone.includes(stepId)) return;
    set({
      missionDone: [...s.missionDone, stepId],
      xp: s.xp + xp,
      lastEvent: { kind: "xp", label: `Mission complete! +${xp} XP`, at: Date.now() },
    });
    persist(get());
    get().touchActivity();
  },

  touchActivity: () => {
    const today = dayStamp();
    const dates = get().activityDates;
    if (!dates.includes(today)) set({ activityDates: [...dates, today].slice(-90) });
    persist(get());
  },
}));

/** Consecutive-day streak ending today or yesterday. */
export function currentStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const set = new Set(dates);
  let streak = 0;
  const d = new Date();
  for (;;) {
    const stamp = d.toISOString().slice(0, 10);
    if (set.has(stamp)) {
      streak++;
      d.setDate(d.getDate() - 1);
    } else break;
  }
  return streak;
}
