import { describe, it, expect } from "vitest";
import { migrateDoc, migrateObjectCostumes } from "../lib/migration";
import {
  ART_LIBRARY,
  BACKDROP_LIBRARY,
  backdropNames,
  costumeCss,
  costumeNames,
  currentBackdrop,
  currentCostume,
  makeColorCostume,
} from "../lib/costumes";
import { generateCode } from "../lib/codegen";
import { blockSetToRules, applyBlockScripts } from "../lib/blockCompiler";
import { createProjectDoc, createObject } from "../lib/defaults";
import { useEditor } from "../stores/editor";
import { DOC_VERSION } from "../lib/types";
import type { BlockNode, Costume, ProjectDoc } from "../lib/types";

const IMG = "data:image/svg+xml;charset=utf-8," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='16' height='16'><rect width='16' height='16' fill='#f00'/></svg>");

describe("v2 → v3 migration", () => {
  function v2Doc(): ProjectDoc {
    const doc = createProjectDoc("Migrate Me");
    doc.version = 2;
    delete doc.decorations;
    const p = createObject("player", 10, 10);
    p.logic = [];
    delete p.costumes;
    const c = createObject("coin", 50, 50);
    c.style = { ...c.style, fill: "#fbbf24", radius: 50 };
    c.costumes = [
      { id: "c1", name: "Gold", fill: "#fbbf24", radius: 50, borderWidth: 0, borderColor: "#fff" },
    ];
    doc.objects = [p, c];
    return doc;
  }

  it("bumps version and seeds backdrops + per-object costume lists", () => {
    const doc = v2Doc();
    const changed = migrateDoc(doc);
    expect(changed).toBe(true);
    expect(doc.version).toBe(DOC_VERSION);
    expect(doc.decorations?.backdrops?.length).toBe(1);
    expect(doc.decorations?.backdrops?.[0].fill).toBe(doc.stage.background);
    expect(doc.decorations?.currentBackdropIndex).toBe(0);

    const player = doc.objects.find((o) => o.type === "player")!;
    expect(player.costumes?.length).toBe(1);
    expect(player.costumes?.[0].fill).toBe(player.style.fill);
    expect(player.currentCostumeIndex).toBe(0);

    const coin = doc.objects.find((o) => o.type === "coin")!;
    expect(coin.costumes?.length).toBe(1);
    expect(coin.costumes?.[0].name).toBe("Gold");
    expect(coin.costumes?.[0].source).toBe("builtin");
  });

  it("leaves already-versioned docs alone", () => {
    const doc = v2Doc();
    migrateDoc(doc);
    const before = JSON.stringify(doc);
    const again = migrateDoc(doc);
    expect(again).toBe(false);
    expect(JSON.stringify(doc)).toBe(before);
  });

  it("seeds a costumes list onto a fresh object (createObject path)", () => {
    const o = createObject("enemy", 0, 0);
    const changed = migrateObjectCostumes(o);
    expect(changed).toBe(true);
    expect(o.costumes?.length).toBe(1);
    expect(o.costumes?.[0].fill).toBe(o.style.fill);
  });

  it("survives legacy costume arrays of plain strings/ids", () => {
    const doc = v2Doc();
    const p = doc.objects.find((o) => o.type === "player")!;
    (p as never as { costumes: unknown[] }).costumes = ["costume1"];
    (p as never as { currentCostume: number }).currentCostume = 0;
    const changed = migrateDoc(doc);
    expect(changed).toBe(true);
    expect(p.costumes?.length).toBe(1);
    expect(p.costumes?.[0].fill).toBe(p.style.fill);
    expect(currentCostume(p)).toMatchObject({ name: "Costume 1" });
  });

  it("maps legacy currentCostume + decorations.backdropColor into v3", () => {
    const doc = v2Doc();
    const coin = doc.objects.find((o) => o.type === "coin")!;
    coin.costumes = [
      { id: "c1", name: "Gold", fill: "#fbbf24", radius: 50, borderWidth: 0, borderColor: "#fff" },
      { id: "c2", name: "Silver", fill: "#c0c0c0", radius: 50, borderWidth: 0, borderColor: "#fff" },
    ];
    (coin as never as { currentCostume: number }).currentCostume = 1;
    (doc as never as { decorations: { backdropColor: string } }).decorations = { backdropColor: "data:image/png;base64,xxxx" };
    const changed = migrateDoc(doc);
    expect(changed).toBe(true);
    expect(coin.currentCostumeIndex).toBe(1);
    expect(doc.decorations?.backdrops?.[0].url).toBe("data:image/png;base64,xxxx");
    expect(coin.currentCostumeIndex).toBe(1);
  });

  it("lifts a legacy single-image costume URL into the first look", () => {
    const doc = v2Doc();
    const p = doc.objects.find((o) => o.type === "player")!;
    (p as never as { costume: string }).costume = "data:image/png;base64,abc";
    const changed = migrateDoc(doc);
    expect(changed).toBe(true);
    expect(p.costumes?.[0].url).toBe("data:image/png;base64,abc");
  });
});

describe("costume helpers", () => {
  it("currentCostume falls back to a synthetic style-derived look", () => {
    const o = createObject("player", 0, 0);
    const c = currentCostume(o);
    expect(c.name).toBe("Costume 1");
    expect(c.fill).toBe(o.style.fill);
  });

  it("costumeCss produces image styling when url is present", () => {
    const c = makeColorCostume("A", { fill: "#123455", radius: 8, borderWidth: 0, borderColor: "#fff" });
    const flat = costumeCss({ ...c, url: undefined });
    expect(flat.backgroundColor).toBe("#123455");
    expect(flat.backgroundImage).toBeUndefined();

    const img = costumeCss({ ...c, url: IMG });
    expect(img.backgroundImage).toBe(`url("${IMG}")`);
    expect(img.backgroundColor).toBe("transparent");
    expect(img.borderRadius).toBe("0px");
  });

  it("name dropdowns reflect project state", () => {
    const doc = createProjectDoc();
    doc.decorations!.backdrops = [
      makeColorCostume("Day", { fill: "#fff", radius: 0, borderWidth: 0, borderColor: "#000" }),
      makeColorCostume("Night", { fill: "#111", radius: 0, borderWidth: 0, borderColor: "#000" }),
    ];
    const o = createObject("player", 0, 0);
    o.costumes = [
      makeColorCostume("Walk", { fill: "#0af", radius: 0, borderWidth: 0, borderColor: "#000" }),
      makeColorCostume("Jump", { fill: "#0af", radius: 0, borderWidth: 0, borderColor: "#000" }),
    ];
    expect(costumeNames(o)).toEqual(["Walk", "Jump"]);
    expect(backdropNames(doc)).toEqual(["Day", "Night"]);
    expect(costumeNames(undefined)).toEqual(["Costume 1"]);
    expect(backdropNames(undefined)).toEqual(["Backdrop 1"]);
  });

  it("currentBackdrop returns the actively selected backdrop", () => {
    const doc = createProjectDoc();
    doc.decorations!.backdrops = [
      makeColorCostume("Day", { fill: "#fff", radius: 0, borderWidth: 0, borderColor: "#000" }),
      makeColorCostume("Night", { fill: "#111", radius: 0, borderWidth: 0, borderColor: "#000" }),
    ];
    doc.decorations!.currentBackdropIndex = 1;
    expect(currentBackdrop(doc)?.name).toBe("Night");
  });

  it("built-in libraries ship art without empty lists", () => {
    expect(ART_LIBRARY.length).toBeGreaterThan(0);
    expect(BACKDROP_LIBRARY.length).toBeGreaterThan(0);
    for (const c of ART_LIBRARY) expect(c.url).toBeTruthy();
    for (const c of BACKDROP_LIBRARY) expect(c.fill).toBeTruthy();
  });
});

describe("costume/backdrop CRUD via the editor store", () => {
  const FILL = { fill: "#22d3ee", radius: 8, borderWidth: 0, borderColor: "#fff" };
  const A = () => makeColorCostume("A", FILL);
  const B = () => makeColorCostume("B", FILL);

  it("adds, renames, duplicates, and deletes a costume, tracking the active look", () => {
    const doc = createProjectDoc("CRUD");
    const p = createObject("player", 0, 0);
    doc.objects = [p];
    p.costumes = [A()];
    p.currentCostumeIndex = 0;
    useEditor.getState().load(doc);

    useEditor.getState().mutate((d) => {
      d.objects[0].costumes!.push(B());
    });
    expect(useEditor.getState().doc!.objects[0].costumes!.length).toBe(2);

    useEditor.getState().mutate((d) => {
      d.objects[0].costumes![1].name = "Boost";
    });
    expect(useEditor.getState().doc!.objects[0].costumes![1].name).toBe("Boost");

    useEditor.getState().mutate((d) => {
      d.objects[0].currentCostumeIndex = 1;
    });
    expect(currentCostume(useEditor.getState().doc!.objects[0]).name).toBe("Boost");

    useEditor.getState().mutate((d) => {
      d.objects[0].costumes!.splice(1, 1);
      d.objects[0].currentCostumeIndex = 0;
    });
    const o = useEditor.getState().doc!.objects[0];
    expect(o.costumes!.length).toBe(1);
    expect(o.currentCostumeIndex).toBe(0);
    expect(currentCostume(o).name).toBe("A");
  });

  it("adds and switches backdrops, keeping stage.background as the fallback", () => {
    const doc = createProjectDoc("CRUD-BD");
    doc.decorations!.backdrops = [makeColorCostume("Day", { fill: "#ffffff", radius: 0, borderWidth: 0, borderColor: "#000000" })];
    doc.decorations!.currentBackdropIndex = 0;
    useEditor.getState().load(doc);

    useEditor.getState().mutate((d) => {
      d.decorations!.backdrops!.push(makeColorCostume("Night", { fill: "#111111", radius: 0, borderWidth: 0, borderColor: "#000000" }));
      d.decorations!.currentBackdropIndex = 1;
    });
    expect(currentBackdrop(useEditor.getState().doc!)?.name).toBe("Night");
    expect(useEditor.getState().doc!.decorations!.backdrops!.length).toBe(2);

    useEditor.getState().mutate((d) => {
      d.decorations!.currentBackdropIndex = 0;
    });
    expect(currentBackdrop(useEditor.getState().doc!)?.name).toBe("Day");
  });
});

describe("codegen — image costumes & backdrops", () => {
  it("emits background-image for image costumes and backdrop", () => {
    const doc = createProjectDoc("Looks");
    const p = createObject("player", 100, 200);
    p.costumes = [
      makeColorCostume("Look 1", { fill: "#22d3ee", radius: 14, borderWidth: 0, borderColor: "#000" }),
      { id: "c2", name: "Boost", fill: "#f00", radius: 0, borderWidth: 0, borderColor: "#fff", url: IMG, source: "generated" as const },
    ];
    p.currentCostumeIndex = 1;
    doc.objects = [p];
    doc.decorations!.backdrops = [
      { id: "b1", name: "Space", fill: "#111", radius: 0, borderWidth: 0, borderColor: "#fff", url: IMG },
    ];
    doc.decorations!.currentBackdropIndex = 0;

    const { css, js } = generateCode(doc);
    expect(css).toContain(`background-image: url("${IMG}")`);
    expect(css).toContain("background-size: cover");
    expect(js).toContain("var BACKDROPS =");
    expect(js).toContain('"name":"Boost"');
    expect(js).toContain(`"url":"${IMG}"`);
    expect(js).toContain("_costumeIndex = 2");
  });

  it("switches costumes and backdrops from actions", () => {
    const doc = createProjectDoc();
    const p = createObject("player", 0, 0);
    p.costumes = [makeColorCostume("A", { fill: "#111111", radius: 0, borderWidth: 0, borderColor: "#000" })];
    p.logic = [{
      id: "r1",
      enabled: true,
      event: { type: "start" },
      actions: [
        { type: "switchCostume", name: "A" },
        { type: "nextBackdrop" },
        { type: "switchBackdrop", name: "Backdrop 1" },
      ],
    }];
    doc.objects = [p];
    const { js } = generateCode(doc);
    expect(js).toContain('switchCostume(player, "A")');
    expect(js).toContain("nextBackdrop();");
    expect(js).toContain('switchBackdrop("Backdrop 1")');
  });

  it("block canvas opcodes compile to look actions", () => {
    const doc = createProjectDoc();
    const o = createObject("player", 0, 0);
    doc.objects = [o];
    const mk = (opcode: string, name?: string): BlockNode => ({
      id: "b-" + opcode,
      opcode,
      shape: "stack",
      inputs: name ? { name: { kind: "literal", value: name } } : {},
      fields: {},
      children: {},
      next: null,
    });
    doc.blockScripts = {
      [o.id]: {
        stacks: [
          {
            id: "s1",
            x: 0,
            y: 0,
            root: {
              id: "hat1", opcode: "when_flag", shape: "hat", inputs: {}, fields: {}, children: {},
              next: mk("switch_costume", "Rocket"),
            },
          },
          {
            id: "s2",
            x: 0,
            y: 0,
            root: {
              id: "hat2", opcode: "when_clicked", shape: "hat", inputs: {}, fields: {}, children: {},
              next: mk("switch_backdrop", "Night"),
            },
          },
        ],
      },
    };
    applyBlockScripts(doc);
    const rules = blockSetToRules(doc.blockScripts?.[o.id]);
    const types = rules.flatMap((r) => r.actions.map((a) => a.type));
    expect(types).toContain("switchCostume");
    expect(types).toContain("switchBackdrop");
    const sc = rules.map((r) => r.actions).flat().find((a) => a.type === "switchCostume");
    expect(sc).toMatchObject({ type: "switchCostume", name: "Rocket" });
    const sb = rules.map((r) => r.actions).flat().find((a) => a.type === "switchBackdrop");
    expect(sb).toMatchObject({ type: "switchBackdrop", name: "Night" });
  });
});

describe("fresh projects are v3 with a single backdrop", () => {
  it("createProjectDoc includes decorations with one backdrop", () => {
    const doc = createProjectDoc();
    expect(doc.version).toBe(DOC_VERSION);
    expect(doc.decorations?.backdrops?.[0]?.fill).toBe(doc.stage.background);
    expect(doc.decorations?.currentBackdropIndex).toBe(0);
  });
  it("codegen still works with a fresh empty doc", () => {
    const { html, css, js } = generateCode(createProjectDoc());
    expect(html).toContain("<div");
    expect(css).toContain("#game");
    expect(js).toContain("requestAnimationFrame");
  });
});