import { describe, it, expect, beforeEach } from "vitest";
import { useEditor } from "../stores/editor";
import { createProjectDoc, createObject } from "../lib/defaults";

beforeEach(() => {
  const doc = createProjectDoc("Drag Test");
  useEditor.getState().load(doc);
  useEditor.setState({ dragBlock: null });
  // Give the test project one sprite to attach logic to.
  useEditor.getState().mutate(
    (d) => void d.objects.push(createObject("player", 100, 200)),
    { history: false }
  );
  useEditor.setState({ dirty: false }); // the seeded object isn't part of the assertions
});

describe("ephemeral drag state", () => {
  it("lives OUTSIDE the project doc", () => {
    const ed = useEditor.getState();
    ed.setDragBlock({ label: "jump", category: "motion" });

    const s = useEditor.getState();
    expect(s.dragBlock).toEqual({ label: "jump", category: "motion" });
    // The dragged-block preview must never serialize into the document…
    expect(JSON.stringify(s.doc)).not.toContain("dragBlock");
    expect(JSON.stringify(s.doc)).not.toContain("category");
  });

  it("does NOT mark the project dirty", () => {
    const ed = useEditor.getState();
    ed.setDragBlock({ label: "playBeep", category: "sound" });

    expect(useEditor.getState().dirty).toBe(false);
  });

  it("is never pushed into the undo history", () => {
    const ed = useEditor.getState();
    ed.pushHistory();
    ed.setDragBlock({ label: "move", category: "motion" });

    const s = useEditor.getState();
    expect(s.past.join("")).not.toContain("dragBlock");
    expect(s.future.join("")).not.toContain("dragBlock");
  });

  it("survives undo/redo without touching doc snapshots", () => {
    const ed = useEditor.getState();
    ed.pushHistory(); // pre-edit snapshot
    ed.setDragBlock({ label: "if", category: "control" });
    ed.undo();
    ed.redo();

    const s = useEditor.getState();
    expect(s.past.join("")).not.toContain("dragBlock");
    expect(s.future.join("")).not.toContain("dragBlock");
    expect(JSON.stringify(s.doc)).not.toContain("dragBlock");
  });

  it("a completed drop records exactly ONE undo step", () => {
    const ed = useEditor.getState();
    ed.pushHistory(); // mimic the drop handler: snapshot once…
    ed.mutate(
      (d) => {
        const o = d.objects[0];
        if (o)
          o.logic.push({
            id: "r-drag",
            enabled: true,
            event: { type: "start" },
            actions: [],
          });
      },
      { history: false } // …then commit without a second snapshot
    );

    expect(useEditor.getState().past.length).toBe(1);
    useEditor.getState().undo();
    const obj = useEditor.getState().doc?.objects[0];
    expect(obj?.logic.find((r) => r.id === "r-drag")).toBeUndefined();
  });
});