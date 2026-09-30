"use client";

// Client-side wrapper for our own /api/generate-image proxy. The real
// provider + key live server-side; this module never sees them. If the
// endpoint is unconfigured or unreachable, generation is simply disabled
// and the Costume Studio falls back to Upload / Library — the editor is
// never blocked (this mirrors the Firestore reachability-probe pattern).

export type GenStyle = "cartoon" | "pixel" | "flat" | "doodle";

export interface GenerateResult {
  ok: boolean;
  url?: string;
  error?: string;
}

export const GEN_STYLES: Array<{ id: GenStyle; label: string }> = [
  { id: "cartoon", label: "Cartoon" },
  { id: "pixel", label: "Pixel art" },
  { id: "flat", label: "Flat" },
  { id: "doodle", label: "Doodle" },
];

let availability: boolean | null = null;
let checking = false;
const subscribers = new Set<(ok: boolean) => void>();

export function subscribeImageGen(cb: (ok: boolean) => void): () => void {
  subscribers.add(cb);
  return () => subscribers.delete(cb);
}

async function probe(): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 3500);
    const res = await fetch("/api/generate-image?probe=1", { signal: ctrl.signal });
    clearTimeout(t);
    if (!res.ok) return false;
    const j = await res.json();
    return !!j?.configured;
  } catch {
    return false;
  }
}

/** Cached reachability check for the configured endpoint. */
export async function checkImageGen(): Promise<boolean> {
  if (availability !== null) return availability;
  if (checking) return false;
  checking = true;
  availability = await probe();
  checking = false;
  subscribers.forEach((cb) => cb(availability!));
  return availability!;
}

/** Spec-facing alias: the image generator is usable iff it's reachable
 *  AND the server reports it configured (never blocks the editor). */
export const imagegenAvailable = checkImageGen;

export async function generateImage(
  prompt: string,
  style: GenStyle,
): Promise<{ dataUrl: string; prompt: string }> {
  const res = await fetch("/api/generate-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt, style }),
  });
  if (!res.ok) {
    const j = await res.json().catch(() => ({}));
    throw new Error(j?.message || `Image generation failed (${res.status}).`);
  }
  const j = await res.json();
  if (!j?.dataUrl) throw new Error("The image service returned nothing.");
  return { dataUrl: j.dataUrl, prompt: j.prompt ?? prompt };
}

/** Spec-facing wrapper: never throws, returns a result the studio can
 *  surface directly ("Try upload instead" when the server is unset). */
export async function generateCostumeImage(
  prompt: string,
  style: GenStyle,
): Promise<GenerateResult> {
  try {
    const { dataUrl } = await generateImage(prompt, style);
    return { ok: true, url: dataUrl };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Generation failed." };
  }
}

/** Downscale + re-encode any image (data URL / blob URL / hosted) into a
 *  compact JPEG data URL so generated + uploaded art fits localStorage and
 *  published games stay small. Falls back to the source untouched. */
export function imageToCompactDataUrl(src: string, max = 256): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * scale));
      const h = Math.max(1, Math.round(img.naturalHeight * scale));
      try {
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("no ctx");
        ctx.fillStyle = "#ffffff"; // JPEG has no alpha — flat key this out
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}