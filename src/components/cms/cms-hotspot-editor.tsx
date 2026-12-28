import { MapPin, Plus, Trash2 } from "lucide-react";

export type HotspotPinDraft = {
  id: string;
  label: string;
  brand?: string;
  x: number;
  y: number;
  href?: string;
  summary?: string;
};

export type HotspotBannerDraft = {
  slug: string;
  name: string;
  eyebrow?: string;
  heading?: string;
  image: string;
  imageAlt?: string;
  placement?: string;
  pins: HotspotPinDraft[];
};

export function CmsHotspotEditor({
  value,
  onChange,
}: {
  value: HotspotBannerDraft;
  onChange: (next: HotspotBannerDraft) => void;
}) {
  const pins = Array.isArray(value.pins) ? value.pins : [];

  function handleImageClick(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    const nextPin: HotspotPinDraft = {
      id: `pin-${Date.now()}`,
      label: `Component ${pins.length + 1}`,
      x: Math.max(2, Math.min(98, x)),
      y: Math.max(2, Math.min(98, y)),
      href: "/brands/mdt",
    };
    onChange({ ...value, pins: [...pins, nextPin] });
  }

  return (
    <div className="ops-stack">
      <div className="ops-banner is-ok">
        <span>Every published hotspot banner automatically renders the full-build quote form directly below it on the site.</span>
      </div>
      <div className="ops-form-grid">
        <label className="ops-field">
          <span>Banner name</span>
          <input value={value.name || ""} onChange={(e) => onChange({ ...value, name: e.target.value })} />
        </label>
        <label className="ops-field">
          <span>Placement</span>
          <select value={value.placement || "homepage"} onChange={(e) => onChange({ ...value, placement: e.target.value })}>
            <option value="homepage">Homepage</option>
            <option value="brand:mdt">MDT Brand Page</option>
            <option value="brand:grayboe">Grayboe Brand Page</option>
            <option value="brand:american-rifle-company">ARC Brand Page</option>
            <option value="brand:hardy">Hardy Brand Page</option>
          </select>
        </label>
        <label className="ops-field">
          <span>Banner photo URL (/images/...)</span>
          <input value={value.image || ""} onChange={(e) => onChange({ ...value, image: e.target.value })} placeholder="/images/uploads/..." />
        </label>
        <label className="ops-field">
          <span>Photo alt text</span>
          <input value={value.imageAlt || ""} onChange={(e) => onChange({ ...value, imageAlt: e.target.value })} />
        </label>
      </div>

      {value.image ? (
        <div>
          <p className="ops-muted" style={{ marginBottom: 8 }}>
            <MapPin size={13} /> Click anywhere on the banner image below to drop a hotspot pin.
          </p>
          <div
            data-testid="banner-editor"
            onClick={handleImageClick}
            style={{ position: "relative", width: "100%", maxWidth: 820, cursor: "crosshair", borderRadius: 6, overflow: "hidden", border: "1px solid var(--ops-line)" }}
          >
            <img src={value.image} alt={value.imageAlt || value.name} style={{ width: "100%", display: "block" }} />
            {pins.map((pin, idx) => (
              <span
                key={pin.id}
                data-testid="banner-pin"
                onClick={(event) => event.stopPropagation()}
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={(event) => {
                  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
                  const rect = event.currentTarget.parentElement!.getBoundingClientRect();
                  const percent = (n: number) => Math.max(2, Math.min(98, Math.round(n * 100)));
                  const next = [...pins];
                  next[idx] = {
                    ...pin,
                    x: percent((event.clientX - rect.left) / rect.width),
                    y: percent((event.clientY - rect.top) / rect.height),
                  };
                  onChange({ ...value, pins: next });
                }}
                title={`${pin.label} (${pin.x}%, ${pin.y}%)`}
                style={{
                  position: "absolute",
                  touchAction: "none",
                  cursor: "move",
                  left: `${pin.x}%`,
                  top: `${pin.y}%`,
                  transform: "translate(-50%, -50%)",
                  width: 26,
                  height: 26,
                  borderRadius: "50%",
                  background: "#ad322c",
                  color: "#fff",
                  border: "2px solid #fff",
                  display: "grid",
                  placeItems: "center",
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                {idx + 1}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      <div className="ops-stack">
        <div className="ops-panel-head">
          <strong>Hotspot pins ({pins.length})</strong>
          <button
            type="button"
            className="ops-btn ops-btn-outline ops-btn-sm"
            onClick={() => onChange({ ...value, pins: [...pins, { id: `pin-${Date.now()}`, label: "New component", x: 50, y: 50, href: "" }] })}
          >
            <Plus size={13} /> Add pin
          </button>
        </div>
        {pins.map((pin, idx) => (
          <div key={pin.id} className="ops-form-grid" style={{ padding: 12, background: "var(--ops-cream)", borderRadius: 6 }}>
            <label className="ops-field">
              <span>Pin #{idx + 1} label</span>
              <input
                value={pin.label}
                onChange={(e) => {
                  const next = [...pins];
                  next[idx] = { ...pin, label: e.target.value };
                  onChange({ ...value, pins: next });
                }}
              />
            </label>
            <label className="ops-field">
              <span>Linked page / product path</span>
              <input
                value={pin.href || ""}
                onChange={(e) => {
                  const next = [...pins];
                  next[idx] = { ...pin, href: e.target.value };
                  onChange({ ...value, pins: next });
                }}
                placeholder="/brands/mdt"
              />
            </label>
            <div className="ops-inline-row ops-full">
              <span className="ops-muted">Position: {pin.x}% × {pin.y}%</span>
              <button
                type="button"
                className="ops-btn ops-btn-outline ops-btn-sm"
                onClick={() => onChange({ ...value, pins: pins.filter((_, i) => i !== idx) })}
              >
                <Trash2 size={13} /> Remove pin
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
