"use client";

import { getFontEmbedCSS, toBlob } from "html-to-image";

// Browser-side PNG export. Cards are rendered at 360x640 CSS px and captured at 3x (1080x1920).

let fontCssPromise: Promise<string> | null = null;

async function waitForImages(node: HTMLElement) {
  const imgs = Array.from(node.querySelectorAll("img"));
  await Promise.all(
    imgs.map((img) =>
      img.complete && img.naturalWidth > 0
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            img.addEventListener("load", () => resolve(), { once: true });
            img.addEventListener("error", () => resolve(), { once: true });
          }),
    ),
  );
}

export async function cardToBlob(node: HTMLElement): Promise<Blob> {
  await document.fonts.ready;
  await waitForImages(node);
  fontCssPromise ??= getFontEmbedCSS(node).catch(() => "");
  const fontEmbedCSS = await fontCssPromise;
  const opts = {
    pixelRatio: 3,
    width: 360,
    height: 640,
    cacheBust: false,
    fontEmbedCSS,
    skipAutoScale: true,
    style: { transform: "none", margin: "0" },
  };
  // Safari sometimes paints images/fonts only on the second pass.
  const isSafari = /^((?!chrome|android).)*safari/i.test(navigator.userAgent);
  if (isSafari) await toBlob(node, opts).catch(() => null);
  const blob = await toBlob(node, opts);
  if (!blob) throw new Error("Export failed");
  return blob;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function zipBlobs(files: { name: string; blob: Blob }[]): Promise<Blob> {
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const f of files) zip.file(f.name, f.blob);
  return zip.generateAsync({ type: "blob", compression: "STORE" });
}

export function tweetIntent(text: string, url: string): string {
  const u = new URL("https://x.com/intent/post");
  u.searchParams.set("text", text);
  u.searchParams.set("url", url);
  return u.toString();
}

export async function shareFiles(files: File[], text: string, url: string): Promise<boolean> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (!nav.share || !nav.canShare || !nav.canShare({ files })) return false;
  try {
    await nav.share({ files, text: `${text} ${url}` });
    return true;
  } catch (err) {
    // User cancelled: treat as handled.
    return (err as DOMException)?.name === "AbortError";
  }
}
