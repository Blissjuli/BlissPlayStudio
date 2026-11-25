"use client";

// Ctrl/Cmd + K opens a small keyboard menu. Every entry performs a real
// action; this is a shortcut layer, not a decorative "coming soon" search.

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { OPEN_A11Y_EVENT, updateA11y } from "@/lib/a11y";
import { useTheme } from "@/lib/theme";

interface Action {
  id: string;
  label: string;
  hint: string;
  run: () => void;
}

export default function CommandPalette() {
  const router = useRouter();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const actions = useMemo<Action[]>(
    () => [
      { id: "demo", label: "Try the live demo", hint: "No sign-up", run: () => router.push("/demo") },
      { id: "new", label: "Start a new page", hint: "Templates", run: () => router.push("/dashboard/new") },
      { id: "projects", label: "Open my projects", hint: "Saved in this browser", run: () => router.push("/dashboard") },
      { id: "learn", label: "Browse lessons", hint: "HTML, CSS, JavaScript", run: () => router.push("/learn") },
      { id: "lab", label: "Open Code Lab", hint: "Practice code", run: () => router.push("/lab") },
      {
        id: "theme",
        label: theme === "dark" ? "Switch to light mode" : "Switch to dark mode",
        hint: "Appearance",
        run: toggle,
      },
      {
        id: "contrast",
        label: "Toggle high contrast",
        hint: "Accessibility",
        run: () => updateA11y({ contrast: !readContrast() }),
      },
      {
        id: "dyslexic",
        label: "Toggle dyslexia-friendly type",
        hint: "Accessibility",
        run: () => updateA11y({ dyslexic: !readDyslexic() }),
      },
      {
        id: "a11y",
        label: "Open accessibility options",
        hint: "Panel",
        run: () => window.dispatchEvent(new Event(OPEN_A11Y_EVENT)),
      },
    ],
    [router, theme, toggle]
  );

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return actions;
    return actions.filter((action) =>
      `${action.label} ${action.hint}`.toLowerCase().includes(needle)
    );
  }, [actions, query]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
        setQuery("");
        setActive(0);
        return;
      }
      if (!open) return;
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setActive((value) =>
          event.key === "ArrowDown"
            ? Math.min(results.length - 1, value + 1)
            : Math.max(0, value - 1)
        );
      }
      if (event.key === "Enter" && results[active]) {
        event.preventDefault();
        runAction(results[active]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // runAction is stable enough for a keydown listener over this small list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, results, active]);

  useEffect(() => {
    if (open) window.setTimeout(() => inputRef.current?.focus(), 0);
  }, [open]);

  const runAction = (action: Action) => {
    setOpen(false);
    action.run();
  };

  if (!open) return null;

  return (
    <div className="wb-palette-backdrop" role="presentation" onMouseDown={() => setOpen(false)}>
      <div
        className="wb-palette card"
        role="dialog"
        aria-modal="true"
        aria-label="Quick actions"
        data-testid="command-palette"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <label className="wb-palette-search">
          <span className="sr-only">Search actions</span>
          <span aria-hidden="true">⌕</span>
          <input
            ref={inputRef}
            value={query}
            placeholder="Type an action… (Esc to close)"
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
          />
        </label>
        {results.length === 0 ? (
          <p className="wb-palette-empty">No matching action. Try “demo”, “theme” or “code”.</p>
        ) : (
          <ul role="listbox" aria-label="Actions">
            {results.map((action, index) => (
              <li key={action.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={index === active}
                  className={`wb-palette-item${index === active ? " is-active" : ""}`}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => runAction(action)}
                >
                  <span>{action.label}</span>
                  <small>{action.hint}</small>
                </button>
              </li>
            ))}
          </ul>
        )}
        <p className="wb-palette-foot">↑↓ to move · Enter to run · Ctrl/Cmd + K to toggle</p>
      </div>
    </div>
  );
}

function readContrast(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.contrast === "high";
}

function readDyslexic(): boolean {
  return typeof document !== "undefined" && document.documentElement.dataset.dyslexic === "on";
}
