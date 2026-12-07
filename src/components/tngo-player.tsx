import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Clock, Play, X } from "lucide-react";
import type { TngoShoppableItem, TngoVideoDoc } from "@/lib/cms-v2-types";
import {
  activeItemAtTime,
  formatSingleZar,
  formatTimecode,
  resolveShoppableAction,
  resolveVideoEmbed,
} from "@/lib/tngo-player";
import { useClientAuth } from "@/components/client-auth";
import "@/styles/tngo-player.css";

/**
 * TNGO TV Shoppable Video Player.
 * Dark theater frame with Custom Nation red `|` bar accent and synchronized shoppable product rail.
 * Never links to /store unless `storeVisible` is explicitly true (staff preview or post-launch).
 */
export function TngoPlayer({
  video,
  storeVisible = false,
}: {
  video: TngoVideoDoc;
  storeVisible?: boolean;
}) {
  const embed = resolveVideoEmbed(video.sourceType, video.sourceUrl);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const auth = useClientAuth();

  const [currentTime, setCurrentTime] = useState(0);
  const [quoteItem, setQuoteItem] = useState<TngoShoppableItem | null>(null);
  const [quoteNote, setQuoteNote] = useState("");
  const [quoteBusy, setQuoteBusy] = useState(false);
  const [quoteMsg, setQuoteMsg] = useState("");
  const [quoteErr, setQuoteErr] = useState("");

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (quoteItem && !el.open) el.showModal();
    if (!quoteItem && el.open) el.close();
  }, [quoteItem]);

  if (!embed) return null;

  const items = Array.isArray(video.items) ? video.items : [];
  const activeItem = embed.mode === "video" ? activeItemAtTime(items, currentTime) : null;

  function seekTo(seconds: number) {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      void videoRef.current.play().catch(() => null);
    }
  }

  async function submitQuote(e: React.FormEvent) {
    e.preventDefault();
    if (!quoteItem) return;
    if (!auth.user) {
      setQuoteItem(null);
      auth.openAuth({ returnTo: typeof window !== "undefined" ? window.location.pathname : "/" });
      return;
    }
    setQuoteBusy(true);
    setQuoteErr("");
    setQuoteMsg("");
    try {
      const res = await fetch("/api/quote", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({
          source: "tngo-player",
          specFamily: quoteItem.brand || video.slug,
          lines: [{ name: `${quoteItem.brand ? `${quoteItem.brand} — ` : ""}${quoteItem.title}`, qty: 1 }],
          message: `From TNGO TV video "${video.title}": ${quoteNote || "Please quote this item."}`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 && (!auth.user || data.code === "CLIENT_SIGNIN_REQUIRED")) {
        setQuoteItem(null);
        auth.openAuth({ returnTo: typeof window !== "undefined" ? window.location.pathname : "/" });
        return;
      }
      if (!res.ok) throw new Error(data.error || "Could not send quote request.");
      setQuoteMsg("Quote request sent. Check your client portal for updates.");
      setQuoteNote("");
    } catch (err) {
      setQuoteErr((err as Error).message);
    } finally {
      setQuoteBusy(false);
    }
  }

  return (
    <section className="tngo-band" aria-labelledby={`tngo-head-${video.slug}`}>
      <div className="tngo-wrap">
        <div className="tngo-header">
          <div>
            <p className="tngo-eyebrow">
              <span className="tngo-pipe" aria-hidden="true">|</span> TNGO TV · SHOPPABLE FILM
            </p>
            <h2 id={`tngo-head-${video.slug}`} className="tngo-title">{video.title}</h2>
            {video.subtitle ? <p className="tngo-sub">{video.subtitle}</p> : null}
          </div>
          <a href="https://tngo.tv" target="_blank" rel="noreferrer" className="tngo-sister-link">
            Watch on tngo.tv <ArrowUpRight size={14} />
          </a>
        </div>

        <div className={`tngo-stage${items.length ? " has-rail" : ""}`}>
          <div className="tngo-video-frame">
            {embed.mode === "video" ? (
              <video
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                poster={video.posterImage || undefined}
                src={embed.src}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              />
            ) : (
              <iframe
                src={embed.src}
                title={video.title}
                loading="lazy"
                allow="autoplay; fullscreen; picture-in-picture"
                allowFullScreen
              />
            )}
          </div>

          {items.length ? (
            <aside className="tngo-rail" aria-label="Featured components in this video">
              <div className="tngo-rail-head">
                <strong>Featured in this video</strong>
                <span>{items.length} item{items.length === 1 ? "" : "s"}</span>
              </div>
              <div className="tngo-rail-track" role="region" aria-label="Shoppable products">
                {items.map((item) => {
                  const action = resolveShoppableAction(item, { storeVisible });
                  const isNow = activeItem?.id === item.id;
                  return (
                    <article key={item.id} className={`tngo-card${isNow ? " is-now" : ""}`}>
                      {item.image ? (
                        <div className="tngo-card-img">
                          <img src={item.image} alt={`${item.brand} ${item.title}`} loading="lazy" />
                        </div>
                      ) : null}
                      <div className="tngo-card-body">
                        <div className="tngo-card-meta-row">
                          <span className="tngo-card-brand">{item.brand}</span>
                          {typeof item.timecodeSeconds === "number" ? (
                            <button
                              type="button"
                              className="tngo-timecode"
                              disabled={embed.mode !== "video"}
                              onClick={() => seekTo(item.timecodeSeconds!)}
                              title="Jump to moment in video"
                            >
                              <Clock size={11} aria-hidden="true" />
                              {formatTimecode(item.timecodeSeconds)}
                            </button>
                          ) : null}
                        </div>
                        <h3 className="tngo-card-title">{item.title}</h3>
                        {isNow ? <span className="tngo-now-pill"><Play size={10} /> On screen now</span> : null}
                        <p className="tngo-card-price">{formatSingleZar(item.priceCents)}</p>
                        <div className="tngo-card-actions">
                          {action.kind === "store" ? (
                            <a href={action.href} className="tngo-btn tngo-btn-red">{action.label}</a>
                          ) : (
                            <button
                              type="button"
                              className="tngo-btn tngo-btn-red"
                              onClick={() => {
                                setQuoteMsg("");
                                setQuoteErr("");
                                setQuoteItem(item);
                              }}
                            >
                              Get Quote
                            </button>
                          )}
                          <a href={action.brandHref} className="tngo-btn tngo-btn-ghost">Explore</a>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {/* Native modal <dialog> for inline quick-quote */}
      <dialog ref={dialogRef} className="tngo-quote-dialog" aria-labelledby="tngo-quote-title" onClose={() => setQuoteItem(null)}>
        {quoteItem ? (
          <form className="tngo-quote-panel" onSubmit={submitQuote}>
            <div className="tngo-quote-head">
              <h1 id="tngo-quote-title">
                <span className="tngo-pipe">|</span> Request Quote
              </h1>
              <button type="button" className="tngo-close" onClick={() => setQuoteItem(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>
            <p className="tngo-quote-item">
              <strong>{quoteItem.brand}</strong> · {quoteItem.title}
            </p>
            {quoteErr ? <p className="tngo-err" role="alert">{quoteErr}</p> : null}
            {quoteMsg ? <p className="tngo-ok" role="status">{quoteMsg}</p> : null}
            <label className="tngo-field">
              <span>Notes (calibre, action footprint, colour, or build details)</span>
              <textarea rows={3} value={quoteNote} onChange={(e) => setQuoteNote(e.target.value)} placeholder="Optional details for our sales desk…" />
            </label>
            <div className="tngo-quote-actions">
              <button type="submit" className="tngo-btn tngo-btn-red" disabled={quoteBusy}>
                {quoteBusy ? "Sending…" : auth.user ? "Send quote request" : "Sign in to request quote"}
              </button>
              <button type="button" className="tngo-btn tngo-btn-ghost" onClick={() => setQuoteItem(null)}>Close</button>
            </div>
          </form>
        ) : null}
      </dialog>
    </section>
  );
}
