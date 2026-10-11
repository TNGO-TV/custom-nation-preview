import { useRef, useState } from "react";

const MAX_EDGE = 2000;
const MAX_BYTES = 1_400_000;

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That file isn’t a photo we can read. Use a JPEG, PNG or WebP."));
    image.src = url;
  });
}

function toBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Resize in the browser (long edge ≤ 2000px) so uploads stay small and fast. */
async function preparePhoto(file: File) {
  const image = await loadImage(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
  const width = Math.round(image.naturalWidth * scale);
  const height = Math.round(image.naturalHeight * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This browser can’t prepare photos. Try Chrome or Safari.");
  // Keep PNG cut-outs transparent; everything else becomes a JPEG.
  const keepPng = file.type === "image/png";
  if (!keepPng) {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(image, 0, 0, width, height);
  URL.revokeObjectURL(image.src);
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

export async function uploadPhoto(file: File): Promise<string> {
  const { blob, width, height } = await preparePhoto(file);
  const query = new URLSearchParams({ w: String(width), h: String(height), name: file.name.slice(0, 160) });
  const response = await fetch(`/api/media?${query}`, { method: "POST", headers: { "content-type": blob.type }, body: blob });
  const json = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!response.ok || !json.url) throw new Error(json.error || "Upload failed. Please try again.");
  return json.url;
}

/** "Upload photo" button for staff forms. Calls onUploaded with the public /images/uploads/… address. */
export function PhotoUploadButton({ label = "Upload photo", onUploaded }: { label?: string; onUploaded: (url: string) => void }) {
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
            onUploaded(await uploadPhoto(file));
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
