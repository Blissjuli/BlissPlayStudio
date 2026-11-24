// Export helpers: ZIP download, Save to Folder (File System Access API)
// and the free-publishing guide that ships inside every export.

import { writeProjectFile } from "./projectFile";
import type { BuiltCode } from "./code";
import type { WebDoc } from "./types";
import { createZip, type ZipFile } from "./zip";

export function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "my-page"
  );
}

export function publishingGuide(doc: WebDoc, origin: string): string {
  const name = doc.name || "My page";
  const slug = slugify(name);
  return `BlissPlayStudio — ${name}
=====================================

Your download
  index.html      The finished page. Open it in any browser.
  ${slug}.blissweb  The editable project. Open it in BlissPlayStudio later.
  README.txt      This guide.

Publish for free (no account needed for the first option)
---------------------------------------------------------
1. Netlify Drop — https://app.netlify.com/drop
   Drag this whole folder onto the page. You get a public link in seconds.
   Free tier, no credit card.

2. GitHub Pages — https://pages.github.com
   Create a repository, upload index.html, then enable Pages in Settings.
   Free for public repositories.

3. Cloudflare Pages — https://pages.cloudflare.com
   Connect a repository, or upload the folder directly. Free tier.

4. Your school or club server
   Copy index.html to the web folder your teacher gives you.

Important
  • Keep the file named index.html so hosts open it automatically.
  • This page is self-contained: CSS and JavaScript are inside the file.
  • Images added by URL still load from their original website.
  • BlissPlayStudio does not host or upload your page for you.

Keep editing
  Open ${slug}.blissweb in BlissPlayStudio (File → Open project file).
  Everything stays on your device unless you choose to share it.

Made with BlissPlayStudio — ${origin}
Learn. Build. Code. Create.
`;
}

export function exportFiles(doc: WebDoc, code: BuiltCode, origin = "https://blissplaystudio.app"): ZipFile[] {
  const slug = slugify(doc.name);
  return [
    { name: "index.html", content: code.full },
    { name: `${slug}.blissweb`, content: writeProjectFile(doc) },
    { name: "README.txt", content: publishingGuide(doc, origin) },
  ];
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadZip(doc: WebDoc, code: BuiltCode, origin?: string): void {
  const bytes = createZip(exportFiles(doc, code, origin));
  triggerDownload(
    new Blob([bytes as BlobPart], { type: "application/zip" }),
    `${slugify(doc.name)}.zip`
  );
}

export function downloadHtml(doc: WebDoc, code: BuiltCode): void {
  triggerDownload(new Blob([code.full], { type: "text/html;charset=utf-8" }), `${slugify(doc.name)}.html`);
}

export function downloadProjectFile(doc: WebDoc): void {
  triggerDownload(
    new Blob([writeProjectFile(doc)], { type: "application/json;charset=utf-8" }),
    `${slugify(doc.name)}.blissweb`
  );
}

interface DirectoryHandleLike {
  getFileHandle: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<{ createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }> }>;
}

type PickerWindow = Window & {
  showDirectoryPicker?: (options?: { mode?: "read" | "readwrite" }) => Promise<DirectoryHandleLike>;
};

export type FolderResult =
  | { ok: true }
  | { ok: false; reason: "unsupported" | "cancelled" | "error"; message: string };

/** Save all export files into a folder the user picks. */
export async function saveToFolder(doc: WebDoc, code: BuiltCode, origin?: string): Promise<FolderResult> {
  const picker = (window as PickerWindow).showDirectoryPicker;
  if (typeof picker !== "function") {
    return {
      ok: false,
      reason: "unsupported",
      message: "This browser cannot write to a folder. Download the ZIP instead — it has the same files.",
    };
  }

  try {
    const directory = await picker({ mode: "readwrite" });
    for (const file of exportFiles(doc, code, origin)) {
      const handle = await directory.getFileHandle(file.name, { create: true });
      const writable = await handle.createWritable();
      await writable.write(typeof file.content === "string" ? file.content : new TextDecoder().decode(file.content));
      await writable.close();
    }
    return { ok: true };
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      return { ok: false, reason: "cancelled", message: "Save to Folder was cancelled. Nothing changed." };
    }
    return {
      ok: false,
      reason: "error",
      message: "The folder could not be written. Download the ZIP instead — it has the same files.",
    };
  }
}
