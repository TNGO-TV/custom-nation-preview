import { useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import {
  HOTSPOT_BANNER_HEIGHT,
  HOTSPOT_BANNER_WIDTH,
  SALES_HOTSPOT_SLOTS,
  asPublishedHotspotBanners,
  type HotspotBanner,
  type HotspotPin,
} from "@/lib/hotspot-banner";
import { usePublishedContent } from "@/lib/use-published-content";

function PinLabel({ pin, onClose }: { pin: HotspotPin; onClose: () => void }) {
  const align = pin.x > 68 ? "end" : "start";
  return (
    <div className={`hotspot-label align-${align}`} role="dialog" aria-label={pin.name}>
      {pin.image ? <img src={pin.image} alt="" /> : null}
      <strong>{pin.name}</strong>
      {pin.price ? <span>{pin.price}</span> : null}
      {pin.href ? (
        <a href={pin.href}>{pin.href.startsWith("http") ? "Open link" : "View"}</a>
      ) : null}
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  );
}

export function HotspotBannerView({ banner }: { banner: HotspotBanner }) {
  const [shown, setShown] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const hasPins = banner.pins.length > 0;
  return (
    <div className="hotspot-banner">
      <div className="hotspot-banner-bar">
        <p>{banner.name}</p>
        {hasPins ? (
          <button type="button" aria-pressed={shown} onClick={() => { setShown((value) => !value); setOpenId(null); }}>
            {shown ? <EyeOff size={16} /> : <Eye size={16} />}
            {shown ? "Hide products" : "Show products"}
          </button>
        ) : null}
      </div>
      <div
        className="hotspot-canvas"
        style={{ aspectRatio: `${HOTSPOT_BANNER_WIDTH} / ${HOTSPOT_BANNER_HEIGHT}` }}
      >
        <img
          src={banner.artwork}
          alt=""
          width={HOTSPOT_BANNER_WIDTH}
          height={HOTSPOT_BANNER_HEIGHT}
        />
        {shown
          ? banner.pins.map((pin) => (
              <div key={pin.id} className={`hotspot-spot${openId === pin.id ? " open" : ""}`} style={{ left: `${pin.x}%`, top: `${pin.y}%` }}>
                <button
                  type="button"
                  className="hotspot-pin"
                  aria-expanded={openId === pin.id}
                  aria-label={pin.name}
                  onClick={() => setOpenId((current) => (current === pin.id ? null : pin.id))}
                >
                  <span />
                </button>
                {openId === pin.id ? <PinLabel pin={pin} onClose={() => setOpenId(null)} /> : null}
              </div>
            ))
          : null}
      </div>
    </div>
  );
}

/** Sale page. Five 1600×500 slots. Published banners fill them in sort order; the rest stay empty. */
export function SalesHotspotSlots() {
  const { hotspotBanners } = usePublishedContent();
  const banners = asPublishedHotspotBanners(hotspotBanners ?? []).slice(0, SALES_HOTSPOT_SLOTS);
  return (
    <section className="hotspot-band sale-hotspot-band" aria-label="Sales banners">
      <div className="wrap">
        {Array.from({ length: SALES_HOTSPOT_SLOTS }, (_, index) => {
          const banner = banners[index];
          if (banner) return <HotspotBannerView key={banner.slug} banner={banner} />;
          return (
            <div className="hotspot-banner" key={`sale-slot-${index + 1}`}>
              <div className="hotspot-banner-bar">
                <p>Banner {index + 1}</p>
              </div>
              <div
                className="hotspot-canvas"
                style={{ aspectRatio: `${HOTSPOT_BANNER_WIDTH} / ${HOTSPOT_BANNER_HEIGHT}` }}
              >
                <span className="hotspot-canvas-empty">1600×500</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Specials page. Every published 1600×500 banner, in sort order; no empty slots. */
export function SpecialsHotspotBanners() {
  const { hotspotBanners } = usePublishedContent();
  const banners = asPublishedHotspotBanners(hotspotBanners ?? []);
  if (!banners.length) return null;
  return (
    <section className="hotspot-band specials-hotspot-band" aria-label="Featured specials">
      <div className="wrap">
        {banners.map((banner) => (
          <HotspotBannerView key={banner.slug} banner={banner} />
        ))}
      </div>
    </section>
  );
}

/** Prominent homepage band. Renders nothing until a published 1600×500 banner exists. */
export function HomeHotspotBanners() {
  const { hotspotBanners } = usePublishedContent();
  const banners = asPublishedHotspotBanners(hotspotBanners ?? []);
  if (!banners.length) return null;
  return (
    <section className="hotspot-band" aria-label="Featured">
      <div className="wrap">
        {banners.map((banner) => (
          <HotspotBannerView key={banner.slug} banner={banner} />
        ))}
      </div>
    </section>
  );
}

export function HotspotBannerFields({
  banner,
  onChange,
}: {
  banner: HotspotBanner;
  onChange: (value: Partial<HotspotBanner>) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const pinsRef = useRef(banner.pins);
  pinsRef.current = banner.pins;
  const [selected, setSelected] = useState<string | null>(banner.pins[0]?.id ?? null);
  const pin = banner.pins.find((item) => item.id === selected) ?? null;

  function writePins(next: HotspotPin[]) {
    onChange({ pins: next, width: HOTSPOT_BANNER_WIDTH, height: HOTSPOT_BANNER_HEIGHT });
  }

  function place(event: ReactMouseEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest(".hotspot-pin, .hotspot-label, .hotspot-pin-fields")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 10000) / 100;
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 10000) / 100;
    const id = `pin-${banner.pins.length + 1}`;
    const unique = banner.pins.some((item) => item.id === id) ? `pin-${Date.now().toString(36)}` : id;
    const next = { id: unique, x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)), name: "Product", price: "", href: "", image: "" };
    writePins([...banner.pins, next]);
    setSelected(unique);
  }

  function drag(event: ReactPointerEvent<HTMLButtonElement>, id: string) {
    event.stopPropagation();
    event.preventDefault();
    const node = frame.current;
    const current = pinsRef.current.find((item) => item.id === id);
    if (!node || !current) return;
    setSelected(id);
    const startX = event.clientX;
    const startY = event.clientY;
    const origin = { x: current.x, y: current.y };
    const move = (ev: globalThis.PointerEvent) => {
      const rect = node.getBoundingClientRect();
      const x = Math.round((origin.x + ((ev.clientX - startX) / rect.width) * 100) * 100) / 100;
      const y = Math.round((origin.y + ((ev.clientY - startY) / rect.height) * 100) * 100) / 100;
      writePins(pinsRef.current.map((item) => (item.id === id ? { ...item, x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) } : item)));
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  function patchPin(value: Partial<HotspotPin>) {
    if (!pin) return;
    writePins(banner.pins.map((item) => (item.id === pin.id ? { ...item, ...value } : item)));
  }

  return (
    <>
      <p className="field-help full">Standard banner. The canvas is 1600×500 and cannot be changed. Click the artwork to drop a pin, then drag it. Set the product name, and a price, link, or image only if you want them on the label.</p>
      <label className="field full">
        Artwork
        <input
          value={banner.artwork}
          onChange={(e) => onChange({ artwork: e.target.value, width: HOTSPOT_BANNER_WIDTH, height: HOTSPOT_BANNER_HEIGHT })}
          maxLength={2048}
          placeholder="/images/… or https://"
        />
        <small className="field-help">Use an existing /images/ path or a complete HTTPS image URL.</small>
      </label>
      <label className="field">
        Display order
        <input type="number" min={0} max={9999} value={banner.sortOrder} onChange={(e) => onChange({ sortOrder: Number(e.target.value), width: HOTSPOT_BANNER_WIDTH, height: HOTSPOT_BANNER_HEIGHT })} />
      </label>
      <label className="cms-switch">
        <input type="checkbox" checked={banner.active} onChange={(e) => onChange({ active: e.target.checked, width: HOTSPOT_BANNER_WIDTH, height: HOTSPOT_BANNER_HEIGHT })} />
        <span>Show on the homepage and in a sale-page slot when published</span>
      </label>
      <div className="field full">
        <strong>1600 × 500</strong>
        <div
          ref={frame}
          className="hotspot-canvas hotspot-canvas-editor"
          style={{ aspectRatio: `${HOTSPOT_BANNER_WIDTH} / ${HOTSPOT_BANNER_HEIGHT}` }}
          onClick={place}
        >
          {banner.artwork ? (
            <img src={banner.artwork} alt="" width={HOTSPOT_BANNER_WIDTH} height={HOTSPOT_BANNER_HEIGHT} />
          ) : (
            <span className="hotspot-canvas-empty">Artwork sits here. Size stays 1600×500.</span>
          )}
          {banner.pins.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`hotspot-pin${selected === item.id ? " open" : ""}`}
              style={{ left: `${item.x}%`, top: `${item.y}%` }}
              aria-label={item.name}
              onPointerDown={(event) => drag(event, item.id)}
              onClick={(event) => {
                event.stopPropagation();
                setSelected(item.id);
              }}
            >
              <span />
            </button>
          ))}
        </div>
      </div>
      {pin ? (
        <div className="field full hotspot-pin-fields">
          <strong>Pin label</strong>
          <label className="field">
            Product name
            <input value={pin.name} onChange={(e) => patchPin({ name: e.target.value })} maxLength={120} required />
          </label>
          <label className="field">
            Price
            <input value={pin.price} onChange={(e) => patchPin({ price: e.target.value })} maxLength={40} placeholder="Optional" />
          </label>
          <label className="field full">
            Link
            <input value={pin.href} onChange={(e) => patchPin({ href: e.target.value })} maxLength={2048} placeholder="Optional. /path or https://" />
          </label>
          <label className="field full">
            Label image
            <input value={pin.image} onChange={(e) => patchPin({ image: e.target.value })} maxLength={2048} placeholder="Optional /images/ path or https://" />
          </label>
          <button
            className="text-link"
            type="button"
            onClick={() => {
              writePins(banner.pins.filter((item) => item.id !== pin.id));
              setSelected(null);
            }}
          >
            Remove pin
          </button>
        </div>
      ) : (
        <p className="field-help full">No pin selected. Click the canvas to add one.</p>
      )}
    </>
  );
}
