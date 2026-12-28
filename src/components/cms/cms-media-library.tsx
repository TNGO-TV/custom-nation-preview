import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Archive, Copy, ImagePlus, Link2, RefreshCw, Upload } from "lucide-react";
import { formatStaffError, opsFetch } from "@/components/operations/operations-helpers";
import { isLikelyWhiteBackground } from "@/lib/cms-v2-types";

type MediaItem = {
  id: string;
  url: string;
  original_name: string;
  size: number;
  width?: number | null;
  height?: number | null;
  alt_text?: string;
  category?: string;
  has_white_bg?: number;
  drive_file_id?: string | null;
  usedOn: string[];
  duplicateWarning: boolean;
  created_at: string;
};

async function prepareImageFile(file: File): Promise<{ blob: Blob; width: number; height: number; whiteBg: boolean }> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read image."));
      el.src = url;
    });
    const maxDim = 2000;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { blob: file, width: w, height: h, whiteBg: false };
    ctx.drawImage(img, 0, 0, w, h);

    // Sample the 4 corners to detect pure-white product cutouts
    const corners: Array<[number, number, number, number]> = [
      [1, 1],
      [Math.max(1, w - 2), 1],
      [1, Math.max(1, h - 2)],
      [Math.max(1, w - 2), Math.max(1, h - 2)],
    ].map(([x, y]) => {
      const p = ctx.getImageData(x, y, 1, 1).data;
      return [p[0], p[1], p[2], p[3]] as [number, number, number, number];
    });
    const whiteBg = isLikelyWhiteBackground(corners);

    const mime = file.type === "image/png" || file.type === "image/webp" ? file.type : "image/jpeg";
    const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b || file), mime, 0.86));
    return { blob, width: w, height: h, whiteBg };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function CmsMediaLibrary({ onPick }: { onPick?: (url: string) => void }) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [uploadCategory, setUploadCategory] = useState("lifestyle");
  const [uploadAlt, setUploadAlt] = useState("");
  const [driveUrl, setDriveUrl] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await opsFetch<{ items: MediaItem[] }>("/api/media");
      setItems(res.items || []);
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleFileUpload(file: File) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const prepared = await prepareImageFile(file);
      const qs = new URLSearchParams({
        w: String(prepared.width),
        h: String(prepared.height),
        alt: uploadAlt,
        category: uploadCategory,
        whiteBg: prepared.whiteBg ? "1" : "0",
      });
      const res = await fetch(`/api/media?${qs}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": prepared.blob.type || "image/jpeg", "x-upload-name": encodeURIComponent(file.name) },
        body: prepared.blob,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Upload failed.");
      setNotice(
        prepared.whiteBg
          ? `Uploaded ${data.url} (flagged as white-background image — avoid placing on cream panels).`
          : `Uploaded ${data.url}.`,
      );
      setUploadAlt("");
      await load();
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setBusy(false);
    }
  }

  async function handleDriveImport(e: React.FormEvent) {
    e.preventDefault();
    if (!driveUrl.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const data = await opsFetch<{ url: string }>("/api/media/import-drive", {
        method: "POST",
        body: JSON.stringify({ driveUrl, category: uploadCategory, altText: uploadAlt }),
      });
      setNotice(`Imported from Google Drive: ${data.url}`);
      setDriveUrl("");
      setUploadAlt("");
      await load();
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setBusy(false);
    }
  }

  async function updateMeta(id: string, patch: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      await opsFetch(`/api/media/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify(patch) });
      await load();
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="ops-stack">
      {error ? <div className="ops-banner is-error" role="alert">{error}</div> : null}
      {notice ? <div className="ops-banner is-ok" role="status">{notice}</div> : null}

      <div className="ops-panel ops-form-grid">
        <div className="ops-full">
          <h3 className="ops-panel-title"><ImagePlus size={16} /> Upload or Import from Google Drive</h3>
          <p className="ops-muted">
            All photos come from Jonathan&apos;s Google Drive. Tag product photos as <strong>Product</strong> so the CMS blocks them from Hero slots and warns if reused on two pages.
          </p>
        </div>
        <label className="ops-field">
          <span>Photo category</span>
          <select value={uploadCategory} onChange={(e) => setUploadCategory(e.target.value)}>
            <option value="lifestyle">Field / Lifestyle (allowed for heroes)</option>
            <option value="product">Product (sliders only — blocked from heroes)</option>
            <option value="hotspot">Hotspot full-build banner</option>
            <option value="news">News cover / inline</option>
            <option value="logo">Brand logo</option>
          </select>
        </label>
        <label className="ops-field">
          <span>Alt text (for SEO &amp; screen readers)</span>
          <input value={uploadAlt} onChange={(e) => setUploadAlt(e.target.value)} placeholder="Describe what is in the photo" />
        </label>
        <label className="ops-field">
          <span><Upload size={13} /> Upload from device (auto-resized ≤ 2000px)</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleFileUpload(f);
              e.currentTarget.value = "";
            }}
          />
        </label>
        <form onSubmit={handleDriveImport} className="ops-field">
          <span><Link2 size={13} /> Import from Google Drive share link</span>
          <div className="ops-inline-row">
            <input
              style={{ flex: 1 }}
              value={driveUrl}
              onChange={(e) => setDriveUrl(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
            />
            <button type="submit" className="ops-btn ops-btn-red" disabled={busy || !driveUrl.trim()}>Import</button>
          </div>
        </form>
      </div>

      <div className="ops-panel">
        <div className="ops-panel-head" style={{ marginBottom: 14 }}>
          <h3 className="ops-panel-title" style={{ margin: 0 }}>Library ({items.length})</h3>
          <button type="button" className="ops-btn ops-btn-outline ops-btn-sm" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
        {loading ? (
          <p className="ops-muted">Loading media library…</p>
        ) : items.length === 0 ? (
          <div className="ops-empty">No uploaded images yet.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 14 }}>
            {items.map((item) => (
              <article key={item.id} style={{ border: "1px solid var(--ops-line)", borderRadius: 6, overflow: "hidden", background: "#fff" }}>
                <div style={{ aspectRatio: "16/10", background: "#111814", overflow: "hidden" }}>
                  <img src={item.url} alt={item.alt_text || item.original_name} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
                </div>
                <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 8, fontSize: 12.5 }}>
                  <div className="ops-inline-row" style={{ justifyContent: "space-between" }}>
                    <span className="ops-status-chip">{item.category || "lifestyle"}</span>
                    {Number(item.has_white_bg) === 1 ? (
                      <span className="ops-status-chip" title="White background detected"><AlertTriangle size={11} /> White bg</span>
                    ) : null}
                  </div>
                  <strong style={{ wordBreak: "break-word" }}>{item.original_name || item.id.slice(0, 8)}</strong>
                  {item.duplicateWarning ? (
                    <p style={{ color: "#ad322c", margin: 0, fontWeight: 600 }}>
                      <AlertTriangle size={12} /> Used on multiple pages: {item.usedOn.join(", ")}
                    </p>
                  ) : item.usedOn?.length ? (
                    <p className="ops-muted" style={{ margin: 0 }}>Used on: {item.usedOn.join(", ")}</p>
                  ) : (
                    <p className="ops-muted" style={{ margin: 0 }}>Not placed on a page yet</p>
                  )}
                  <input
                    defaultValue={item.alt_text || ""}
                    placeholder="Alt text…"
                    onBlur={(e) => {
                      if (e.target.value !== (item.alt_text || "")) void updateMeta(item.id, { altText: e.target.value });
                    }}
                    className="ops-input"
                    style={{ fontSize: 12 }}
                  />
                  <div className="ops-inline-row">
                    {onPick ? (
                      <button type="button" className="ops-btn ops-btn-red ops-btn-sm" onClick={() => onPick(item.url)}>Use</button>
                    ) : null}
                    <button
                      type="button"
                      className="ops-btn ops-btn-outline ops-btn-sm"
                      onClick={() => {
                        void navigator.clipboard?.writeText(item.url);
                        setNotice(`Copied ${item.url}`);
                      }}
                    >
                      <Copy size={12} /> URL
                    </button>
                    <button
                      type="button"
                      className="ops-btn ops-btn-outline ops-btn-sm"
                      disabled={busy}
                      onClick={() => void updateMeta(item.id, { archived: true })}
                    >
                      <Archive size={12} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
