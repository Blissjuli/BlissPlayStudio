// Share links without a database. The whole page (blocks + theme) is
// compressed into the URL hash. Nothing is uploaded anywhere.

import { readProjectFile, WEBSITE_FILE_FORMAT } from "./projectFile";
import type { WebDoc } from "./types";

export const SHARE_PREFIX = "p=";

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

async function deflate(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  } catch {
    return null;
  }
}

async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error("This browser cannot open compressed share links. Ask for a .blissweb file instead.");
  }
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function compactDoc(doc: WebDoc) {
  return {
    version: 1,
    id: "shared",
    name: doc.name,
    theme: doc.theme,
    remixOf: doc.remixOf,
    challenge: doc.challenge,
    nodes: doc.nodes,
  };
}

/** Encodes a document as a URL-safe, compressed share payload. */
export async function encodeShare(doc: WebDoc): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(compactDoc(doc)));
  const packed = await deflate(bytes);
  return packed ? `z${toBase64Url(packed)}` : `j${toBase64Url(bytes)}`;
}

export async function decodeShare(payload: string): Promise<WebDoc> {
  if (!payload) throw new Error("This share link is empty.");
  const kind = payload.charAt(0);
  const body = payload.slice(1);
  if (kind !== "z" && kind !== "j") throw new Error("This share link is not a BlissPlayStudio page.");
  let bytes = fromBase64Url(body);
  if (kind === "z") bytes = await inflate(bytes);
  const json = new TextDecoder().decode(bytes);
  const parsed = JSON.parse(json) as Record<string, unknown>;
  return readProjectFile(
    JSON.stringify({ format: WEBSITE_FILE_FORMAT, version: 1, doc: parsed })
  );
}

/** Full URL for the read-only viewer. */
export async function shareUrl(doc: WebDoc, origin?: string): Promise<string> {
  const base = origin ?? (typeof window === "undefined" ? "" : window.location.origin);
  const payload = await encodeShare(doc);
  return `${base}/share#${SHARE_PREFIX}${payload}`;
}

export function readSharePayload(hash: string): string {
  const raw = hash.replace(/^#/, "");
  if (raw.startsWith(SHARE_PREFIX)) return raw.slice(SHARE_PREFIX.length);
  return raw;
}
