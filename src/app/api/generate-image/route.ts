import { NextResponse } from "next/server";

// AI art proxy — this route never ships the provider key to the browser.
// The client only talks to this endpoint; a real image provider is
// optional. When IMAGEGEN_ENDPOINT is not configured the route reports
// `configured: false` and the Costume Studio disables the "Generate"
// button (upload + library still work) — the editor is never blocked.

export const runtime = "nodejs";

const ENDPOINT = process.env.IMAGEGEN_ENDPOINT ?? "";
const API_KEY = process.env.IMAGEGEN_API_KEY ?? "";
const configured = ENDPOINT.trim().length > 0;

async function urlToDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    const mime = (res.headers.get("content-type") ?? "image/png").split(";")[0];
    return `data:${mime};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET() {
  return NextResponse.json({ configured });
}

// OPTIONS lets the client probe cheaply (204-style without a body round-trip).
export async function OPTIONS() {
  return NextResponse.json({ configured });
}

export async function POST(req: Request) {
  if (!configured) {
    return NextResponse.json(
      { error: "not_configured", message: "AI generation isn't set up on this server yet." },
      { status: 501 },
    );
  }

  const body = await req.json().catch(() => ({}));
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt) {
    return NextResponse.json({ error: "prompt_required", message: "Describe what you want to draw." }, { status: 400 });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
      },
      body: JSON.stringify({ prompt, style: body?.style ?? "cartoon" }),
      signal: controller.signal,
    });
    if (!res.ok) {
      return NextResponse.json(
        { error: "provider_error", message: "The image provider rejected this request.", status: res.status },
        { status: 502 },
      );
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (contentType.includes("application/json")) {
      const json = await res.json();
      const dataUrl =
        json?.dataUrl ?? json?.data?.dataUrl ?? (json?.url ? await urlToDataUrl(json.url) : null);
      if (!dataUrl) {
        return NextResponse.json({ error: "no_image", message: "The provider returned no image." }, { status: 502 });
      }
      return NextResponse.json({ dataUrl, prompt });
    }

    const buf = await res.arrayBuffer();
    const mime = contentType.split(";")[0] || "image/png";
    return NextResponse.json({ dataUrl: `data:${mime};base64,${Buffer.from(buf).toString("base64")}`, prompt });
  } catch {
    return NextResponse.json({ error: "provider_unreachable", message: "The image provider couldn't be reached." }, { status: 502 });
  } finally {
    clearTimeout(timeout);
  }
}