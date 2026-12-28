import { useRef, useState } from "react";
import { calmRight, framed } from "@/lib/photo-frame";

const MAX_EDGE = 2000;
/** A photo across the whole page is kept at the set banner size. */
const WIDE_EDGE = 2560;
const MAX_BYTES = 1_400_000;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("That file isn’t a photo we can read. Use a JPEG, PNG or WebP."));
    };
    image.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Resize in the browser (long edge ≤ 2000px) so uploads stay small and fast. */
async function preparePhoto(file: File, fit: boolean, edge: number) {
  const image = await loadImage(file);
  const source = fit ? framed(image) : image;
  const [fullWidth, fullHeight] = source instanceof HTMLImageElement ? [source.naturalWidth, source.naturalHeight] : [source.width, source.height];
  const scale = Math.min(1, edge / Math.max(fullWidth, fullHeight));
  const width = Math.round(fullWidth * scale);
  const height = Math.round(fullHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can’t prepare photos. Try Chrome or Safari.");
  // Keep PNG cut-outs transparent; everything else becomes a JPEG.
  const keepPng = file.type === "image/png" && !fit && edge === MAX_EDGE;
  if (!keepPng) {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(source, 0, 0, width, height);
  let blob = keepPng ? await toBlob(canvas, "image/png") : await toBlob(canvas, "image/jpeg", 0.86);
  if (blob && blob.size > MAX_BYTES && keepPng) blob = await toBlob(canvas, "image/webp", 0.9);
  for (const quality of [0.78, 0.68, 0.58]) {
    if (!blob || blob.size <= MAX_BYTES) break;
    blob = await toBlob(canvas, "image/jpeg", quality);
  }
  if (!blob) throw new Error("We couldn’t prepare that photo.");
  if (blob.size > MAX_BYTES) throw new Error("That photo is still too large after resizing. Try a smaller one.");
  return { blob, width, height };
}

export async function uploadPhoto(file: File, { fit = false, wide = false } = {}): Promise<string> {
  const { blob, width, height } = await preparePhoto(file, fit, wide ? WIDE_EDGE : MAX_EDGE);
  const query = new URLSearchParams({ w: String(width), h: String(height) });
  const response = await fetch(`/api/media?${query}`, { method: "POST", headers: { "content-type": blob.type, "x-upload-name": encodeURIComponent(file.name) }, body: blob });
  const json = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !json.url) throw new Error(json.error || "Upload failed. Please try again.");
  return json.url;
}

/** A photo shown whole across a page has to be 16:9 already, because photos are never cropped. Answers whether its right side is the calmer one. */
async function requireWide(file: File): Promise<boolean> {
  const picture = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => null);
  if (!picture) throw new Error("This photo could not be opened. Use a JPG, PNG or WebP picture.");
  const { width, height } = picture;
  let right: boolean;
  try {
    right = calmRight(picture);
  } finally {
    picture.close();
  }
  if (Math.abs(width / height / (16 / 9) - 1) >= 0.02) throw new Error(`This photo is ${width} x ${height} pixels. The page shows the whole photo in 16:9, so save it as 2560 x 1440 or 1920 x 1080 first.`);
  if (width < 1600) throw new Error(`This photo is ${width} x ${height} pixels, too small for a computer screen. Use one that is at least 1920 x 1080.`);
  return right;
}

/** "Upload photo" button for staff forms. Calls onUploaded with the public /images/uploads/… address. `fit` puts a product photo in a 16:9 frame without cutting it; `wide` is for a photo across the page. */
export function PhotoUploadButton({ label = "Upload photo", wide = false, fit = false, onUploaded }: { label?: string; wide?: boolean; fit?: boolean; onUploaded: (url: string, right: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <span className="photo-upload">
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setBusy(true);
          setError("");
          try {
            const right = wide && (await requireWide(file));
            onUploaded(await uploadPhoto(file, { fit, wide }), right);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Upload failed.");
          } finally {
            setBusy(false);
          }
        }}
      />
      <button className="button small" type="button" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : label}
      </button>
      {error ? <small className="field-help" role="alert" style={{ color: "#ad322c" }}>{error}</small> : null}
    </span>
  );
}
