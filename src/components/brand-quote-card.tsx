import { useMemo, useState } from "react";
import { useClientSession } from "@/components/client-auth";
import { Link } from "@/components/site-chrome";
import type { CollectionItem } from "@/lib/catalogue";
import { money } from "@/lib/money";
import { usePublishedContent } from "@/lib/use-published-content";

function chips(value: string[] | undefined) {
  return (value || []).map((item) => item.trim()).filter(Boolean);
}

export function isLiveQuoteCard(item: CollectionItem) {
  if (!item?.name?.trim()) return false;
  const hasPhoto = Boolean(item.image?.trim() || chips(item.photos).length);
  const hasOption = chips(item.colours).length + chips(item.calibres).length + chips(item.inlets).length > 0;
  const hasPrice = Number(item.priceCents) > 0;
  return hasPhoto || hasOption || hasPrice;
}

export function BrandQuoteCard({ item }: { item: CollectionItem }) {
  const photos = chips(item.photos).length ? chips(item.photos) : item.image ? [item.image] : [];
  const colours = chips(item.colours);
  const calibres = chips(item.calibres);
  const inlets = chips(item.inlets);
  const [photo, setPhoto] = useState(0);
  const [colour, setColour] = useState(colours[0] || "");
  const [calibre, setCalibre] = useState(calibres[0] || "");
  const [inlet, setInlet] = useState(inlets[0] || "");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const { user, loading } = useClientSession();
  const price = Number(item.priceCents) > 0 ? money(item.priceCents) : "";

  const lines = useMemo(() => {
    const rows = [{ stepKey: "product", name: item.name, sku: item.sku || "" }];
    if (colour) rows.push({ stepKey: "colour", name: colour, sku: "" });
    if (calibre) rows.push({ stepKey: "calibre", name: calibre, sku: "" });
    if (inlet) rows.push({ stepKey: "inlet", name: inlet, sku: "" });
    return rows;
  }, [item.name, item.sku, colour, calibre, inlet]);

  async function sendQuote() {
    if (loading) return;
    if (!user) {
      window.location.href = `/account?next=${encodeURIComponent(window.location.pathname + "#quote-cards")}`;
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch("/api/quote", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          fullName: user.name,
          email: user.email,
          phone: user.phone,
          specFamily: "centrefire",
          message: `${item.brand} ${item.name}`,
          lines,
        }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body.error || "Quote could not be sent.");
      setNotice(`Quote ${String(body.id || "").slice(0, 8).toUpperCase()} is with the team.`);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Quote could not be sent.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="quote-card">
      {photos[photo] ? (
        <div className="quote-card-media">
          <img src={photos[photo]} alt={item.name} />
          {photos.length > 1 ? (
            <div className="quote-card-thumbs">
              {photos.map((src, index) => (
                <button key={src + index} type="button" className={index === photo ? "on" : ""} onClick={() => setPhoto(index)}>
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
      <div className="quote-card-copy">
        {item.brand ? (
          <p className="eyebrow">
            <span className="red-line" />
            {item.brand}
          </p>
        ) : null}
        <h3>{item.name}</h3>
        {item.description ? <p>{item.description}</p> : null}
        {price ? <strong className="quote-card-price">{price}</strong> : null}
        {colours.length ? <ChipRow label="Colour" items={colours} value={colour} onChange={setColour} /> : null}
        {calibres.length ? <ChipRow label="Calibre" items={calibres} value={calibre} onChange={setCalibre} /> : null}
        {inlets.length ? <ChipRow label="Action / inlet" items={inlets} value={inlet} onChange={setInlet} /> : null}
        {notice ? <p className={notice.startsWith("Quote") ? "quote-card-ok" : "quote-card-alert"}>{notice}</p> : null}
        {!user && !loading ? (
          <p className="quote-card-help">
            <Link href="/account">Sign in or register</Link> to send the quote.
          </p>
        ) : null}
        <button className="button red" type="button" disabled={busy || loading} onClick={() => void sendQuote()}>
          {busy ? "Sending…" : user ? "Send quote" : "Sign in to send quote"}
        </button>
      </div>
    </article>
  );
}

function ChipRow({
  label,
  items,
  value,
  onChange,
}: {
  label: string;
  items: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="quote-card-chips">
      <span>{label}</span>
      <div>
        {items.map((entry) => (
          <button key={entry} type="button" className={entry === value ? "on" : ""} onClick={() => onChange(entry)}>
            {entry}
          </button>
        ))}
      </div>
    </div>
  );
}

export function BrandQuoteGrid({ items, brandName }: { items: CollectionItem[]; brandName: string }) {
  const live = items.filter(isLiveQuoteCard);
  if (!live.length) return null;
  return (
    <section className="quote-card-grid wrap" id="quote-cards">
      <p className="eyebrow">
        <span className="red-line" />
        {brandName}
      </p>
      <h2>Choose a model.</h2>
      <div className="quote-card-list">
        {live.map((item) => (
          <BrandQuoteCard key={item.slug} item={item} />
        ))}
      </div>
    </section>
  );
}

export function BrandHouseQuotes({ brandSlug, brandName }: { brandSlug: string; brandName: string }) {
  const { collection } = usePublishedContent();
  return (
    <BrandQuoteGrid
      items={collection.filter((item) => item.brandSlug === brandSlug)}
      brandName={brandName}
    />
  );
}
