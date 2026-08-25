"use client";

import { create } from "zustand";

type Theme = "dark" | "light";

interface ThemeState {
  theme: Theme;
  toggle: () => void;
  setTheme: (t: Theme) => void;
}

export const useTheme = create<ThemeState>((set, get) => ({
  theme: "dark",
  toggle: () => {
    const next = get().theme === "dark" ? "light" : "dark";
    set({ theme: next });
    applyTheme(next);
  },
  setTheme: (t) => {
    set({ theme: t });
    applyTheme(t);
  },
}));

function applyTheme(t: Theme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", t);
  localStorage.setItem("bliss.theme", t);
}

export function hydrateTheme() {
  if (typeof window === "undefined") return;
  const saved = localStorage.getItem("bliss.theme") as Theme | null;
  const t = saved === "light" ? "light" : "dark";
  useTheme.getState().setTheme(t);
}
