import { Film, Plus, Trash2 } from "lucide-react";
import type { TngoShoppableItem, TngoVideoDoc, TngoVideoSourceType } from "@/lib/cms-v2-types";

const PLACEMENT_OPTIONS = [
  { id: "homepage", label: "Homepage (TNGO Showcase)" },
  { id: "brand:mdt", label: "Brand: MDT" },
  { id: "brand:american-rifle-company", label: "Brand: American Rifle Company" },
  { id: "brand:hardy", label: "Brand: Hardy Rifle" },
  { id: "brand:grayboe", label: "Brand: Grayboe" },
  { id: "brand:international-barrels", label: "Brand: International Barrels (IBI)" },
  { id: "brand:voere", label: "Brand: VOERE" },
  { id: "brand:hst-mechanik", label: "Brand: HST Mechanik" },
  { id: "brand:falcon-optics", label: "Brand: Falcon Optics" },
  { id: "brand:kroseg", label: "Brand: Kroseg Precision" },
];

export function CmsTngoEditor({
  value,
  onChange,
}: {
  value: TngoVideoDoc;
  onChange: (next: TngoVideoDoc) => void;
}) {
  const placements = Array.isArray(value.placements) ? value.placements : [];
  const items = Array.isArray(value.items) ? value.items : [];

  function togglePlacement(id: string) {
    const next = placements.includes(id) ? placements.filter((p) => p !== id) : [...placements, id];
    onChange({ ...value, placements: next });
  }

  function addItem() {
    const item: TngoShoppableItem = {
      id: `item-${Date.now()}`,
      title: "",
      brand: "",
      image: "",
      timecodeSeconds: null,
      storeProductSlug: "",
      storeShelf: "chassis-stocks",
      brandHref: "/brands/mdt",
      priceCents: null,
      ctaMode: "auto",
    };
    onChange({ ...value, items: [...items, item] });
  }

  return (
    <div className="ops-stack">
      <div className="ops-banner is-ok">
        <span>
          <Film size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
          While /store is hidden, public shoppers clicking a tagged item open a <strong>Get Quote</strong> drawer or brand page (never leaking /store links).
        </span>
      </div>

      <div className="ops-form-grid">
        <label className="ops-field">
          <span>Video title</span>
          <input value={value.title || ""} onChange={(e) => onChange({ ...value, title: e.target.value })} placeholder="e.g. MDT ACC Elite on the Karoo Range" />
        </label>
        <label className="ops-field">
          <span>Source type</span>
          <select value={value.sourceType || "tngo"} onChange={(e) => onChange({ ...value, sourceType: e.target.value as TngoVideoSourceType })}>
            <option value="tngo">TNGO TV Embed URL</option>
            <option value="mp4">Direct MP4 Video (supports timed moments)</option>
            <option value="hls">HLS Stream (.m3u8, supports timed moments)</option>
            <option value="stream">Cloudflare Stream Embed</option>
            <option value="youtube">YouTube URL</option>
          </select>
        </label>
        <label className="ops-field ops-full">
          <span>Video URL</span>
          <input value={value.sourceUrl || ""} onChange={(e) => onChange({ ...value, sourceUrl: e.target.value })} placeholder="https://tngo.tv/... or https://.../video.mp4" />
        </label>
        <label className="ops-field">
          <span>Poster image (/images/...)</span>
          <input value={value.posterImage || ""} onChange={(e) => onChange({ ...value, posterImage: e.target.value })} placeholder="/images/uploads/..." />
        </label>
        <label className="ops-field">
          <span>Subtitle / short summary</span>
          <input value={value.subtitle || ""} onChange={(e) => onChange({ ...value, subtitle: e.target.value })} />
        </label>
      </div>

      <div>
        <strong style={{ display: "block", marginBottom: 8, fontSize: 13 }}>Where this TNGO Player appears</strong>
        <div className="ops-inline-row">
          {PLACEMENT_OPTIONS.map((p) => (
            <label key={p.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 10px", background: "var(--ops-cream)", borderRadius: 4, fontSize: 12.5, cursor: "pointer" }}>
              <input type="checkbox" checked={placements.includes(p.id)} onChange={() => togglePlacement(p.id)} />
              <span>{p.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="ops-stack">
        <div className="ops-panel-head">
          <strong>Shoppable Product Links ({items.length})</strong>
          <button type="button" className="ops-btn ops-btn-outline ops-btn-sm" onClick={addItem}>
            <Plus size={13} /> Tag product
          </button>
        </div>
        {items.map((item, idx) => (
          <div key={item.id} className="ops-form-grid" style={{ padding: 14, background: "var(--ops-cream)", borderRadius: 6 }}>
            <label className="ops-field">
              <span>Product title</span>
              <input
                value={item.title}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, title: e.target.value };
                  onChange({ ...value, items: next });
                }}
              />
            </label>
            <label className="ops-field">
              <span>Brand</span>
              <input
                value={item.brand}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, brand: e.target.value };
                  onChange({ ...value, items: next });
                }}
              />
            </label>
            <label className="ops-field">
              <span>Single ZAR price (blank = Get Quote)</span>
              <input
                inputMode="decimal"
                value={item.priceCents != null ? String(item.priceCents / 100) : ""}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  const next = [...items];
                  next[idx] = { ...item, priceCents: raw ? Math.round(Number(raw) * 100) : null };
                  onChange({ ...value, items: next });
                }}
                placeholder="Leave blank for Get Quote"
              />
            </label>
            <label className="ops-field">
              <span>Appears at seconds (optional, e.g. 42)</span>
              <input
                type="number"
                min={0}
                value={item.timecodeSeconds ?? ""}
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  const next = [...items];
                  next[idx] = { ...item, timecodeSeconds: raw ? Math.max(0, Math.round(Number(raw))) : null };
                  onChange({ ...value, items: next });
                }}
              />
            </label>
            <label className="ops-field">
              <span>Store product slug (optional)</span>
              <input
                value={item.storeProductSlug || ""}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, storeProductSlug: e.target.value.trim() };
                  onChange({ ...value, items: next });
                }}
                placeholder="e.g. mdt-acc-elite"
              />
            </label>
            <label className="ops-field">
              <span>Brand / fallback URL</span>
              <input
                value={item.brandHref || ""}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, brandHref: e.target.value.trim() };
                  onChange({ ...value, items: next });
                }}
                placeholder="/brands/mdt"
              />
            </label>
            <label className="ops-field ops-full">
              <span>Product photo URL (/images/...)</span>
              <input
                value={item.image || ""}
                onChange={(e) => {
                  const next = [...items];
                  next[idx] = { ...item, image: e.target.value.trim() };
                  onChange({ ...value, items: next });
                }}
              />
            </label>
            <div className="ops-full">
              <button
                type="button"
                className="ops-btn ops-btn-outline ops-btn-sm"
                onClick={() => onChange({ ...value, items: items.filter((_, i) => i !== idx) })}
              >
                <Trash2 size={13} /> Remove tag
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
