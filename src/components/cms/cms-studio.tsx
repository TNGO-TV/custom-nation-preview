import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Archive,
  Calendar,
  Eye,
  Film,
  Globe,
  History,
  Image,
  MapPin,
  Newspaper,
  Plus,
  RotateCcw,
  Save,
  Send,
  Sparkles,
  FileText,
  Wrench,
  Home,
  Award,
} from "lucide-react";
import { formatStaffError, opsFetch, shortDate } from "@/components/operations/operations-helpers";
import {
  computeMonFriCadenceSlots,
  SYNDICATION_PARTNERS,
  type CmsDocumentKind,
  type CmsDocumentRecord,
  type TngoVideoDoc,
} from "@/lib/cms-v2-types";
import { CmsMediaLibrary } from "./cms-media-library";
import { CmsHotspotEditor, type HotspotBannerDraft } from "./cms-hotspot-editor";
import { CmsTngoEditor } from "./cms-tngo-editor";
import homepageSeed from "@/lib/homepage-data.json";
import hotspotSeed from "@/lib/hotspot-banner-data.json";
import newsSeed from "@/lib/news-data.json";
import { seoForBrand } from "@/lib/brand-seo";
import termsMarkdown from "@/content/legal/terms-and-conditions.md?raw";

type AreaId = "homepage" | "brand" | "go-custom" | "special" | "hotspot-banner" | "news" | "usa" | "page" | "media" | "tngo-video";

const CMS_AREAS: readonly { id: AreaId; label: string; Icon: any }[] = [
  { id: "homepage", label: "Homepage", Icon: Home },
  { id: "brand", label: "Brands", Icon: Award },
  { id: "go-custom", label: "Go Custom", Icon: Wrench },
  { id: "special", label: "Specials", Icon: Sparkles },
  { id: "hotspot-banner", label: "Hotspots", Icon: MapPin },
  { id: "news", label: "News", Icon: Newspaper },
  { id: "usa", label: "SA–USA", Icon: Globe },
  { id: "page", label: "Pages", Icon: FileText },
  { id: "media", label: "Media", Icon: Image },
  { id: "tngo-video", label: "TNGO Videos", Icon: Film },
];

const ALL_BRANDS = [
  { slug: "american-rifle-company", title: "American Rifle Company" },
  { slug: "falcon-optics", title: "Falcon Optical Systems" },
  { slug: "grayboe", title: "Grayboe Rifle Stocks" },
  { slug: "hardy", title: "Hardy Rifle Engineering" },
  { slug: "hst-mechanik", title: "HST Mechanik" },
  { slug: "international-barrels", title: "International Barrels (IBI)" },
  { slug: "kroseg", title: "Kroseg Precision" },
  { slug: "mdt", title: "MDT" },
  { slug: "voere", title: "VOERE" },
];

const GO_CUSTOM_SLUGS = [
  { slug: "actions", title: "Go Custom — Actions" },
  { slug: "barrels", title: "Go Custom — Barrels" },
  { slug: "barreled-actions", title: "Go Custom — Barreled Actions" },
];

const STATIC_PAGES = [
  { slug: "about", title: "About Us (/about)" },
  { slug: "contact", title: "Contact (/contact)" },
  { slug: "terms", title: "Terms & Conditions (/terms)" },
  { slug: "privacy", title: "Privacy Notice (/privacy)" },
];

function previewUrlFor(kind: CmsDocumentKind, slug: string): string {
  switch (kind) {
    case "homepage":
      return "/?preview=1";
    case "brand":
      return `/brands/${slug}?preview=1`;
    case "go-custom":
      return `/go-custom/${slug}?preview=1`;
    case "special":
      return `/specials/${slug}?preview=1`;
    case "news":
      return `/news/${slug}?preview=1`;
    case "usa":
      return "/usa?preview=1";
    case "page":
      return `/${slug}?preview=1`;
    default:
      return "/?preview=1";
  }
}

const BUILTIN_HOTSPOTS = (hotspotSeed as { banners?: Array<Record<string, any>> }).banners ?? [];
const BUILTIN_NEWS = (newsSeed as { articles?: Array<Record<string, any>> }).articles ?? [];

function slugifyTitle(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function defaultContentFor(kind: CmsDocumentKind, slug: string, title: string): Record<string, unknown> {
  if (kind === "homepage") {
    return {
      slug: "home",
      title: "Homepage",
      eyebrow: homepageSeed.heroEyebrow || "South Africa",
      heroTitle: `${homepageSeed.heroTitleLine1 || "Custom Nation."} ${homepageSeed.heroTitleLine2 || "Built on excellence."}`.trim(),
      lede: homepageSeed.heroBody || "Rooted in South Africa. Connected to the world.",
      heroImage: "/images/heroes/home-hero-mountain.jpg",
      mantra: homepageSeed.experienceTitle || "Break the market. Positively.",
      seoTitle: "Custom Nation | Precision Rifles, Components & SA–USA",
      seoDescription: homepageSeed.heroBody || "Rooted in South Africa. Connected to the world. Precision rifles, components, and direct SA–USA sourcing.",
    };
  }
  if (kind === "brand") {
    const seo = seoForBrand(slug);
    return {
      slug,
      name: title,
      headline: title,
      description: seo?.description || "",
      heroImage: "",
      heroAlt: `${title} in the field`,
      story: [seo?.description || ""],
      slides: [],
      specs: [],
      seoTitle: seo?.title || `${title} in South Africa | Custom Nation`,
      seoDescription: seo?.description || "",
    };
  }
  if (kind === "usa") {
    return {
      slug: "usa",
      title: "SA–USA",
      tagline: "500,000+ US distributor SKUs, sourced and quoted for South Africa",
      heroImage: "/images/usa/usa-hero-pof.jpg",
      rigHeadline: "This is RIG.",
      rigCopy: homepageSeed.usaBody || "Search 500,000+ US distributor products and see one landed South African rand estimate — shipped direct from our Arizona & Las Vegas FFLs under our approved export licences.",
      fflSummary: "Group-owned FFLs in Arizona & Las Vegas · Export licences approved in USA, Canada & Europe.",
    };
  }
  if (kind === "news") {
    const builtIn = BUILTIN_NEWS.find((a) => a.slug === slug);
    if (builtIn) {
      const bodyArr = Array.isArray(builtIn.body)
        ? builtIn.body
        : String(builtIn.body || "")
            .split(/\n\n+/)
            .filter(Boolean);
      return {
        slug: builtIn.slug,
        name: builtIn.name || title,
        summary: builtIn.description || "",
        image: builtIn.image || "",
        body: bodyArr.length ? bodyArr : [""],
        syndication: ["tngo", "shotbonus", "ammosync"],
        publishedAt: builtIn.publishedAt || new Date().toISOString(),
      };
    }
    return {
      slug,
      name: title,
      summary: "",
      image: "",
      body: [""],
      syndication: ["tngo", "shotbonus", "ammosync"],
      publishedAt: new Date().toISOString(),
    };
  }
  if (kind === "hotspot-banner") {
    const builtIn = BUILTIN_HOTSPOTS.find((b) => b.slug === slug);
    if (builtIn) {
      return {
        slug: builtIn.slug,
        name: builtIn.name || title,
        image: builtIn.artwork || "",
        imageAlt: `${builtIn.name || title} hotspot banner`,
        placement: "homepage",
        pins: Array.isArray(builtIn.pins)
          ? builtIn.pins.map((p: any) => ({
              id: p.id || "",
              x: Number(p.x ?? 50),
              y: Number(p.y ?? 50),
              label: p.name || p.label || "",
              href: p.href || "",
              price: p.price || "",
            }))
          : [],
      };
    }
    return { slug, name: title, image: "", imageAlt: "", placement: "homepage", pins: [] };
  }
  if (kind === "tngo-video") {
    return { slug, title, subtitle: "", sourceType: "tngo", sourceUrl: "", posterImage: "", posterAlt: "", placements: ["homepage"], items: [] };
  }
  if (kind === "go-custom") {
    return { slug, title, intro: "", cards: [] };
  }
  if (kind === "special") {
    return { slug, name: title, headline: title, summary: "", image: "", priceZar: null, specs: [] };
  }
  if (kind === "page" && slug === "terms") {
    return { slug, title: "Terms & Conditions", markdown: termsMarkdown };
  }
  return { slug, title, markdown: "" };
}

export function CmsStudio() {
  const [area, setArea] = useState<AreaId>("homepage");
  const [docs, setDocs] = useState<CmsDocumentRecord[]>([]);
  const [selectedSlug, setSelectedSlug] = useState("home");
  const [draftTitle, setDraftTitle] = useState("Homepage");
  const [draftObj, setDraftObj] = useState<Record<string, unknown>>(defaultContentFor("homepage", "home", "Homepage"));
  const [latestArticle, setLatestArticle] = useState<CmsDocumentRecord | null>(null);
  const [revisions, setRevisions] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [scheduleInput, setScheduleInput] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const cadenceSlots = computeMonFriCadenceSlots();

  const loadArea = useCallback(async (targetArea: AreaId) => {
    if (targetArea === "media") return;
    setLoading(true);
    setError("");
    try {
      const res = await opsFetch<{ documents: CmsDocumentRecord[] }>(`/api/cms/v2/list?kind=${encodeURIComponent(targetArea)}`);
      const list = res.documents || [];
      setDocs(list);

      let initialSlug = list[0]?.slug || "";
      let initialTitle = list[0]?.title || "";
      if (targetArea === "homepage") {
        initialSlug = "home";
        initialTitle = "Homepage";
      } else if (targetArea === "usa") {
        initialSlug = "usa";
        initialTitle = "SA–USA";
      } else if (targetArea === "brand") {
        initialSlug = list[0]?.slug || ALL_BRANDS[0].slug;
        initialTitle = list[0]?.title || ALL_BRANDS[0].title;
      } else if (targetArea === "go-custom") {
        initialSlug = list[0]?.slug || GO_CUSTOM_SLUGS[0].slug;
        initialTitle = list[0]?.title || GO_CUSTOM_SLUGS[0].title;
      } else if (targetArea === "page") {
        initialSlug = list[0]?.slug || STATIC_PAGES[0].slug;
        initialTitle = list[0]?.title || STATIC_PAGES[0].title;
      } else if (targetArea === "hotspot-banner") {
        initialSlug = list[0]?.slug || BUILTIN_HOTSPOTS[0]?.slug || "";
        initialTitle = list[0]?.title || BUILTIN_HOTSPOTS[0]?.name || "";
      } else if (targetArea === "news") {
        initialSlug = list[0]?.slug || BUILTIN_NEWS[0]?.slug || "";
        initialTitle = list[0]?.title || BUILTIN_NEWS[0]?.name || "";
      }

      if (initialSlug) {
        const found = list.find((d) => d.slug === initialSlug);
        setSelectedSlug(initialSlug);
        setDraftTitle(found?.title || initialTitle);
        setDraftObj(found?.draft || defaultContentFor(targetArea, initialSlug, initialTitle));
      } else {
        setSelectedSlug("");
        setDraftTitle("");
        setDraftObj({});
      }
    } catch (e) {
      setError(formatStaffError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setWarnings([]);
    setNotice("");
    setShowHistory(false);
    void loadArea(area);
  }, [area, loadArea]);

  const currentDoc = docs.find((d) => d.slug === selectedSlug && d.kind === area) || null;
  const articleVersion = area === "news" ? { expectedRevision: currentDoc?.revision ?? 0 } : {};

  // A late acknowledgement belongs to the selection and edits that sent it.
  const selection = useRef(0);
  const historyRequest = useRef(0);
  const [articleHistoryLoading, setArticleHistoryLoading] = useState(false);
  const renderedDraft = useRef(draftObj);
  useLayoutEffect(() => {
    selection.current += 1;
    if (area === "news") {
      setShowHistory(false);
      setRevisions([]);
      setArticleHistoryLoading(false);
    }
  }, [area, selectedSlug]);
  useLayoutEffect(() => { renderedDraft.current = draftObj; }, [draftObj]);

  function rememberArticle(document: CmsDocumentRecord) {
    setDocs(previous => [document, ...previous.filter(item => item.id !== document.id)]);
    setLatestArticle(null);
  }

  async function handleSaveError(error: unknown, stillSelected = () => true) {
    if (!stillSelected()) return;
    const message = formatStaffError(error);
    setError(message);
    if (area !== "news" || !message.startsWith("Article changed.")) return;
    setLatestArticle(null);
    try {
      const { documents } = await opsFetch<{ documents: CmsDocumentRecord[] }>("/api/cms/v2/list?kind=news");
      if (!stillSelected()) return;
      const latest = documents.find(item => item.slug === selectedSlug);
      if (latest) setLatestArticle(latest);
      else setError("Article unavailable. Copy your edits before leaving this page.");
    } catch {
      if (!stillSelected()) return;
      setError("Could not load the latest article. Your edits are still here. Try saving again.");
    }
  }

  useEffect(() => { setLatestArticle(null); }, [area, selectedSlug]);

  function pickEntry(slug: string, fallbackTitle: string) {
    if (area === "media") return;
    const found = docs.find((d) => d.slug === slug);
    setSelectedSlug(slug);
    setDraftTitle(found?.title || fallbackTitle);
    setDraftObj(found?.draft || defaultContentFor(area, slug, fallbackTitle));
    setWarnings([]);
    setNotice("");
    setShowHistory(false);
  }

  async function saveDraft() {
    if (area === "media" || !selectedSlug) return;
    const submittedSelection = selection.current;
    const stillSelected = () => area !== "news" || selection.current === submittedSelection;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await opsFetch<{ document: CmsDocumentRecord; warnings?: string[] }>("/api/cms/v2/save", {
        method: "POST",
        body: JSON.stringify({ kind: area, slug: selectedSlug, title: draftTitle || selectedSlug, content: draftObj, ...articleVersion }),
      });
      if (!stillSelected()) return;
      if (area === "news" && renderedDraft.current !== draftObj) {
        rememberArticle(res.document);
        setWarnings([]);
        setNotice("Earlier changes saved. Your newer edits are still unsaved.");
        return;
      }
      setWarnings(res.warnings || []);
      setNotice("Draft saved.");
      if (area === "news") rememberArticle(res.document);
      else await loadArea(area);
      setSelectedSlug(res.document.slug);
      setDraftObj(res.document.draft);
    } catch (e) {
      await handleSaveError(e, stillSelected);
    } finally {
      setBusy(false);
    }
  }

  async function runDocAction(endpoint: "publish" | "unpublish" | "archive" | "restore" | "schedule" | "rollback", extra: Record<string, unknown> = {}) {
    if (area === "media" || !selectedSlug) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      // Save latest draft before publishing or scheduling
      if (endpoint === "publish" || endpoint === "schedule") {
        await opsFetch("/api/cms/v2/save", {
          method: "POST",
          body: JSON.stringify({ kind: area, slug: selectedSlug, title: draftTitle || selectedSlug, content: draftObj, ...articleVersion }),
        });
      }
      const res = await opsFetch<{ document: CmsDocumentRecord; warnings?: string[] }>(`/api/cms/v2/${endpoint}`, {
        method: "POST",
        body: JSON.stringify({ kind: area, slug: selectedSlug, ...extra }),
      });
      if (res.warnings) setWarnings(res.warnings);
      setNotice(
        endpoint === "publish"
          ? "Published live to customnation.co.za."
          : endpoint === "schedule"
            ? "Scheduled for automatic publishing."
            : endpoint === "rollback"
              ? "Draft rolled back — click Publish when ready to push live."
              : `Updated (${endpoint}).`,
      );
      if (area === "news") rememberArticle(res.document);
      else await loadArea(area);
      setSelectedSlug(res.document.slug);
      setDraftObj(res.document.draft);
    } catch (e) {
      await handleSaveError(e);
    } finally {
      setBusy(false);
    }
  }

  async function openHistory() {
    if (area === "media" || !selectedSlug) return;
    const requestId = ++historyRequest.current;
    const selected = selection.current;
    const relevant = () => requestId === historyRequest.current && selected === selection.current;
    setShowHistory((v) => !v);
    if (showHistory) return;
    if (area === "news") {
      setArticleHistoryLoading(true);
      setRevisions([]);
    }
    try {
      const res = await opsFetch<{ revisions: any[] }>(`/api/cms/v2/revisions?kind=${encodeURIComponent(area)}&slug=${encodeURIComponent(selectedSlug)}`);
      if (relevant()) setRevisions(res.revisions || []);
    } catch (e) {
      if (!relevant()) return;
      setShowHistory(false);
      setError(formatStaffError(e));
    } finally {
      if (area === "news" && relevant()) setArticleHistoryLoading(false);
    }
  }

  function createNewItem(e: React.FormEvent) {
    e.preventDefault();
    if (area === "media") return;
    const slug = newSlug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    if (!slug) return;
    if (area === "news" && docs.some(item => item.slug === slug)) {
      setError("An article already uses this address. Select it to edit or choose another address.");
      return;
    }
    const title = newTitle.trim() || slug;
    setSelectedSlug(slug);
    setDraftTitle(title);
    setDraftObj(defaultContentFor(area, slug, title));
    setNewSlug("");
    setNewTitle("");
    setNotice(`New draft "${title}" ready — fill it in and click Save draft or Publish.`);
  }

  const sidebarItems: Array<{ slug: string; title: string; status: string }> =
    area === "brand"
      ? ALL_BRANDS.map((b) => {
          const d = docs.find((x) => x.slug === b.slug);
          return { slug: b.slug, title: d?.title || b.title, status: d?.status || "live (built-in)" };
        })
      : area === "go-custom"
        ? GO_CUSTOM_SLUGS.map((g) => {
            const d = docs.find((x) => x.slug === g.slug);
            return { slug: g.slug, title: d?.title || g.title, status: d?.status || "live (built-in)" };
          })
        : area === "page"
          ? STATIC_PAGES.map((p) => {
              const d = docs.find((x) => x.slug === p.slug);
              return { slug: p.slug, title: d?.title || p.title, status: d?.status || "live (built-in)" };
            })
          : area === "hotspot-banner"
            ? [
                ...BUILTIN_HOTSPOTS.map((b) => {
                  const d = docs.find((x) => x.slug === b.slug);
                  return { slug: b.slug, title: d?.title || b.name || b.slug, status: d?.status || "live (built-in)" };
                }),
                ...docs
                  .filter((d) => !BUILTIN_HOTSPOTS.some((b) => b.slug === d.slug))
                  .map((d) => ({ slug: d.slug, title: d.title, status: d.status })),
              ]
            : area === "news"
              ? [
                  ...docs.map((d) => ({ slug: d.slug, title: d.title, status: d.status })),
                  ...BUILTIN_NEWS.filter((a) => !docs.some((d) => d.slug === a.slug)).map((a) => ({
                    slug: a.slug,
                    title: a.name || a.slug,
                    status: "live (built-in)",
                  })),
                ]
              : docs.map((d) => ({ slug: d.slug, title: d.title, status: d.status }));

  const canCreateMultiple = area === "news" || area === "special" || area === "hotspot-banner" || area === "tngo-video";

  return (
    <section className="ops-screen" aria-labelledby="ops-website-title">
      <header className="ops-header">
        <div>
          <h1 id="ops-website-title" className="ops-title">
            <span className="ops-pipe" aria-hidden="true">|</span> Website
          </h1>
          <p className="ops-sub">Edit, preview, publish, schedule, and roll back every page, brand, special, hotspot, news story, media asset, and TNGO video.</p>
        </div>
      </header>

      <div className="ops-subtabs" role="tablist" aria-label="Website content areas">
        {CMS_AREAS.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={area === id}
            className="ops-subtab"
            onClick={() => setArea(id)}
          >
            <Icon size={14} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {error ? <div className="ops-banner is-error" role="alert">{error}</div> : null}
      {area === "news" && latestArticle?.slug === selectedSlug ? (
        <section className="ops-card" aria-label="Article review">
          <strong>Latest saved article · Revision {latestArticle.revision}</strong>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify(latestArticle.draft, null, 2)}</pre>
          <p>Compare these saved details with your edits below. Merge the changes you want to keep before saving.</p>
          <button type="button" className="ops-btn ops-btn-outline" disabled={busy} onClick={() => {
            rememberArticle(latestArticle);
            setError("");
            setNotice("Your edits are still in the form. Save draft to record your merged version.");
          }}>I reviewed this revision</button>
        </section>
      ) : null}
      {notice ? <div className="ops-banner is-ok" role="status">{notice}</div> : null}
      {warnings.length ? (
        <div className="ops-banner is-error" role="status">
          <div>
            <strong><AlertTriangle size={14} /> Owner guardrail warnings:</strong>
            <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
              {warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          </div>
        </div>
      ) : null}

      {area === "media" ? (
        <CmsMediaLibrary />
      ) : (
        <div className={area === "homepage" || area === "usa" ? "" : "ops-split"}>
          {area !== "homepage" && area !== "usa" ? (
            <div className="ops-list-pane ops-stack">
              {canCreateMultiple ? (
                <form onSubmit={createNewItem} className="ops-panel" style={{ padding: 14 }}>
                  <strong style={{ display: "block", marginBottom: 8, fontSize: 13 }}>Create new {area.replace("-", " ")}</strong>
                  <div className="ops-stack" style={{ gap: 8 }}>
                    <input
                      className="ops-input"
                      value={newTitle}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewTitle(val);
                        if (!newSlug || newSlug === slugifyTitle(newTitle)) {
                          setNewSlug(slugifyTitle(val));
                        }
                      }}
                      placeholder="Title (e.g. Monday Match Report)"
                      required
                    />
                    <input
                      className="ops-input"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value)}
                      placeholder="Web address (auto-filled from title)"
                      required
                    />
                    <button type="submit" className="ops-btn ops-btn-red ops-btn-sm"><Plus size={13} /> New draft</button>
                  </div>
                </form>
              ) : null}
              {loading ? (
                <p className="ops-muted">Loading…</p>
              ) : (
                <ul className="ops-card-list">
                  {sidebarItems.map((item) => (
                    <li key={item.slug}>
                      <button
                        type="button"
                        className={`ops-list-card${selectedSlug === item.slug ? " is-selected" : ""}`}
                        onClick={() => pickEntry(item.slug, item.title)}
                      >
                        <strong className="ops-card-title">{item.title}</strong>
                        <div className="ops-card-foot">
                          <span className="ops-muted">/{item.slug}</span>
                          <span className="ops-status-chip">{item.status}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}

          <div className="ops-detail-pane">
            {!selectedSlug ? (
              <div className="ops-empty">Select an item or create a new draft on the left.</div>
            ) : (
              <div className="ops-panel ops-stack">
                {/* Uniform CMS Toolbar */}
                <div className="ops-panel-head" style={{ borderBottom: "1px solid var(--ops-line)", paddingBottom: 14 }}>
                  <div>
                    <span className="ops-status-chip">{currentDoc?.status || "new draft"}</span>{" "}
                    <strong style={{ marginLeft: 8 }}>{draftTitle || selectedSlug}</strong>
                    {currentDoc?.updatedBy ? (
                      <span className="ops-muted" style={{ marginLeft: 10 }}>
                        Rev {currentDoc.revision} · {currentDoc.updatedBy} · {shortDate(currentDoc.updatedAt)}
                      </span>
                    ) : null}
                  </div>
                  <div className="ops-inline-row">
                    <button type="button" className="ops-btn ops-btn-outline ops-btn-sm" disabled={busy} onClick={() => void saveDraft()}>
                      <Save size={13} /> Save draft
                    </button>
                    <a className="ops-btn ops-btn-outline ops-btn-sm" href={previewUrlFor(area, selectedSlug)} target="_blank" rel="noreferrer">
                      <Eye size={13} /> Preview
                    </a>
                    <button type="button" className="ops-btn ops-btn-red ops-btn-sm" disabled={busy} onClick={() => void runDocAction("publish")}>
                      <Send size={13} /> Publish
                    </button>
                    {currentDoc?.status === "published" ? (
                      <button type="button" className="ops-btn ops-btn-outline ops-btn-sm" disabled={busy} onClick={() => void runDocAction("unpublish")}>
                        Unpublish
                      </button>
                    ) : null}
                    <button type="button" className="ops-btn ops-btn-outline ops-btn-sm" onClick={() => void openHistory()}>
                      <History size={13} /> History
                    </button>
                    <button type="button" className="ops-btn ops-btn-outline ops-btn-sm" disabled={busy} onClick={() => void runDocAction("archive")}>
                      <Archive size={13} /> Archive
                    </button>
                  </div>
                </div>

                {/* Revision History & Rollback Drawer */}
                {showHistory ? (
                  <div style={{ padding: 14, background: "var(--ops-cream)", borderRadius: 6 }}>
                    <strong style={{ display: "block", marginBottom: 8 }}>Revision History</strong>
                    {area === "news" && articleHistoryLoading ? (
                      <p className="ops-muted" role="status">Loading article history…</p>
                    ) : revisions.length === 0 ? (
                      <p className="ops-muted">No saved revisions yet.</p>
                    ) : (
                      <ul className="ops-simple-list">
                        {revisions.map((rev) => (
                          <li key={rev.id}>
                            <span>
                              <strong>Rev {rev.revision}</strong> · {rev.action} · {rev.actor_email} · {shortDate(rev.created_at)}
                              {rev.note ? ` — ${rev.note}` : ""}
                            </span>
                            <button
                              type="button"
                              className="ops-btn ops-btn-outline ops-btn-sm"
                              disabled={busy}
                              onClick={() => void runDocAction("rollback", { revision: rev.revision })}
                            >
                              <RotateCcw size={12} /> Rollback
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : null}

                {/* Specialized Editors by Kind */}
                {area === "hotspot-banner" ? (
                  <CmsHotspotEditor
                    value={draftObj as unknown as HotspotBannerDraft}
                    onChange={(next) => {
                      setDraftTitle(next.name);
                      setDraftObj(next as unknown as Record<string, unknown>);
                    }}
                  />
                ) : area === "tngo-video" ? (
                  <CmsTngoEditor
                    value={draftObj as unknown as TngoVideoDoc}
                    onChange={(next) => {
                      setDraftTitle(next.title);
                      setDraftObj(next as unknown as Record<string, unknown>);
                    }}
                  />
                ) : area === "news" ? (
                  <div className="ops-stack">
                    <div className="ops-form-grid">
                      <label className="ops-field">
                        <span>Headline</span>
                        <input
                          value={String(draftObj.name || "")}
                          onChange={(e) => {
                            setDraftTitle(e.target.value);
                            setDraftObj({ ...draftObj, name: e.target.value });
                          }}
                        />
                      </label>
                      <label className="ops-field">
                        <span>Cover image URL (/images/...)</span>
                        <input value={String(draftObj.image || "")} onChange={(e) => setDraftObj({ ...draftObj, image: e.target.value })} />
                      </label>
                      <label className="ops-field ops-full">
                        <span>Summary / excerpt</span>
                        <input value={String(draftObj.summary || "")} onChange={(e) => setDraftObj({ ...draftObj, summary: e.target.value })} />
                      </label>
                      <label className="ops-field ops-full">
                        <span>Article body (paragraphs separated by blank lines; Markdown headings/lists supported)</span>
                        <textarea
                          rows={10}
                          value={Array.isArray(draftObj.body) ? draftObj.body.join("\n\n") : String(draftObj.body || "")}
                          onChange={(e) => setDraftObj({ ...draftObj, body: e.target.value.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean) })}
                        />
                      </label>
                    </div>

                    {/* Syndication toggles */}
                    <div>
                      <strong style={{ display: "block", marginBottom: 6, fontSize: 13 }}>Syndication feeds (canonical stays on customnation.co.za)</strong>
                      <div className="ops-inline-row">
                        {SYNDICATION_PARTNERS.map((partner) => {
                          const list = Array.isArray(draftObj.syndication) ? (draftObj.syndication as string[]) : [];
                          const checked = list.includes(partner.id);
                          return (
                            <label key={partner.id} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const next = checked ? list.filter((x) => x !== partner.id) : [...list, partner.id];
                                  setDraftObj({ ...draftObj, syndication: next });
                                }}
                              />
                              <span>{partner.label}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mon-Fri SAST Schedule Presets */}
                    <div style={{ padding: 14, background: "var(--ops-cream)", borderRadius: 6 }}>
                      <strong style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, fontSize: 13 }}>
                        <Calendar size={14} /> Schedule publish (Mon–Fri SAST cadence)
                      </strong>
                      <div className="ops-inline-row" style={{ marginBottom: 10 }}>
                        {cadenceSlots.map((slot) => (
                          <button
                            key={slot.id}
                            type="button"
                            className="ops-btn ops-btn-outline ops-btn-sm"
                            onClick={() => setScheduleInput(slot.scheduledAt)}
                          >
                            {slot.label}
                          </button>
                        ))}
                      </div>
                      <div className="ops-inline-row">
                        <input
                          className="ops-input"
                          style={{ minWidth: 260 }}
                          value={scheduleInput}
                          onChange={(e) => setScheduleInput(e.target.value)}
                          placeholder="2026-12-07T08:00:00+02:00"
                        />
                        <button
                          type="button"
                          className="ops-btn ops-btn-red ops-btn-sm"
                          disabled={busy || !scheduleInput.trim()}
                          onClick={() => void runDocAction("schedule", { scheduledAt: scheduleInput })}
                        >
                          Schedule publish
                        </button>
                      </div>
                    </div>
                  </div>
                ) : area === "homepage" ? (
                  <div className="ops-form-grid">
                    <label className="ops-field ops-full">
                      <span>Hero eyebrow</span>
                      <input value={String(draftObj.eyebrow || "")} onChange={(e) => setDraftObj({ ...draftObj, eyebrow: e.target.value })} />
                    </label>
                    <label className="ops-field">
                      <span>Hero headline</span>
                      <input value={String(draftObj.heroTitle || "")} onChange={(e) => setDraftObj({ ...draftObj, heroTitle: e.target.value })} />
                    </label>
                    <label className="ops-field">
                      <span>Hero lifestyle photo (never a product photo)</span>
                      <input value={String(draftObj.heroImage || "")} onChange={(e) => setDraftObj({ ...draftObj, heroImage: e.target.value })} />
                    </label>
                    <label className="ops-field ops-full">
                      <span>Hero lede</span>
                      <input value={String(draftObj.lede || "")} onChange={(e) => setDraftObj({ ...draftObj, lede: e.target.value })} />
                    </label>
                    <label className="ops-field ops-full">
                      <span>Mantra</span>
                      <textarea rows={2} value={String(draftObj.mantra || "")} onChange={(e) => setDraftObj({ ...draftObj, mantra: e.target.value })} />
                    </label>
                    <label className="ops-field ops-full">
                      <span>Introduction paragraph</span>
                      <textarea rows={2} value={String(draftObj.introduction || "")} onChange={(e) => setDraftObj({ ...draftObj, introduction: e.target.value })} />
                    </label>
                    <label className="ops-field">
                      <span>SEO Title (≤ 60 chars)</span>
                      <input maxLength={60} value={String(draftObj.seoTitle || "")} onChange={(e) => setDraftObj({ ...draftObj, seoTitle: e.target.value })} />
                    </label>
                    <label className="ops-field">
                      <span>SEO Meta Description (≤ 155 chars)</span>
                      <input maxLength={155} value={String(draftObj.seoDescription || "")} onChange={(e) => setDraftObj({ ...draftObj, seoDescription: e.target.value })} />
                    </label>
                  </div>
                ) : area === "brand" ? (
                  <div className="ops-form-grid">
                    <label className="ops-field">
                      <span>Brand name</span>
                      <input value={String(draftObj.name || "")} onChange={(e) => { setDraftTitle(e.target.value); setDraftObj({ ...draftObj, name: e.target.value }); }} />
                    </label>
                    <label className="ops-field">
                      <span>Hero lifestyle image (/images/...)</span>
                      <input value={String(draftObj.heroImage || "")} onChange={(e) => setDraftObj({ ...draftObj, heroImage: e.target.value })} />
                    </label>
                    <label className="ops-field ops-full">
                      <span>Headline</span>
                      <input value={String(draftObj.headline || "")} onChange={(e) => setDraftObj({ ...draftObj, headline: e.target.value })} />
                    </label>
                    <label className="ops-field ops-full">
                      <span>Intro / description</span>
                      <textarea rows={4} value={String(draftObj.description || "")} onChange={(e) => setDraftObj({ ...draftObj, description: e.target.value })} />
                    </label>
                    <label className="ops-field">
                      <span>SEO Title (≤ 60 chars)</span>
                      <input maxLength={60} value={String(draftObj.seoTitle || "")} onChange={(e) => setDraftObj({ ...draftObj, seoTitle: e.target.value })} />
                    </label>
                    <label className="ops-field">
                      <span>SEO Description (≤ 155 chars)</span>
                      <input maxLength={155} value={String(draftObj.seoDescription || "")} onChange={(e) => setDraftObj({ ...draftObj, seoDescription: e.target.value })} />
                    </label>
                  </div>
                ) : area === "usa" ? (
                  <div className="ops-form-grid">
                    <label className="ops-field ops-full">
                      <span>Tagline</span>
                      <input value={String(draftObj.tagline || "")} onChange={(e) => setDraftObj({ ...draftObj, tagline: e.target.value })} />
                    </label>
                    <label className="ops-field">
                      <span>RIG headline</span>
                      <input value={String(draftObj.rigHeadline || "")} onChange={(e) => setDraftObj({ ...draftObj, rigHeadline: e.target.value })} />
                    </label>
                    <label className="ops-field">
                      <span>Hero image (/images/...)</span>
                      <input value={String(draftObj.heroImage || "")} onChange={(e) => setDraftObj({ ...draftObj, heroImage: e.target.value })} />
                    </label>
                    <label className="ops-field ops-full">
                      <span>RIG intro copy (no duties/VAT/margin build-up)</span>
                      <textarea rows={3} value={String(draftObj.rigCopy || "")} onChange={(e) => setDraftObj({ ...draftObj, rigCopy: e.target.value })} />
                    </label>
                    <label className="ops-field ops-full">
                      <span>Arizona / Las Vegas FFL &amp; export licences bar</span>
                      <input value={String(draftObj.fflSummary || "")} onChange={(e) => setDraftObj({ ...draftObj, fflSummary: e.target.value })} />
                    </label>
                  </div>
                ) : area === "page" ? (
                  <div className="ops-stack">
                    <label className="ops-field">
                      <span>Page title</span>
                      <input value={String(draftObj.title || "")} onChange={(e) => { setDraftTitle(e.target.value); setDraftObj({ ...draftObj, title: e.target.value }); }} />
                    </label>
                    <label className="ops-field">
                      <span>Body copy (Markdown)</span>
                      <textarea rows={14} value={String(draftObj.markdown || "")} onChange={(e) => setDraftObj({ ...draftObj, markdown: e.target.value })} />
                    </label>
                  </div>
                ) : (
                  /* Go Custom & Specials structured editor */
                  <div className="ops-form-grid">
                    <label className="ops-field">
                      <span>Title</span>
                      <input value={String(draftObj.name || draftObj.title || "")} onChange={(e) => { setDraftTitle(e.target.value); setDraftObj({ ...draftObj, name: e.target.value, title: e.target.value }); }} />
                    </label>
                    <label className="ops-field">
                      <span>Image URL (/images/...)</span>
                      <input value={String(draftObj.image || "")} onChange={(e) => setDraftObj({ ...draftObj, image: e.target.value })} />
                    </label>
                    <label className="ops-field ops-full">
                      <span>Summary / intro</span>
                      <textarea rows={3} value={String(draftObj.summary || draftObj.intro || "")} onChange={(e) => setDraftObj({ ...draftObj, summary: e.target.value, intro: e.target.value })} />
                    </label>
                    {area === "special" ? (
                      <label className="ops-field">
                        <span>Single ZAR Price (blank = Get Quote)</span>
                        <input
                          inputMode="decimal"
                          value={draftObj.priceZar != null ? String(draftObj.priceZar) : ""}
                          onChange={(e) => {
                            const zar = e.target.value.trim() ? Number(e.target.value) : null;
                            setDraftObj({
                              ...draftObj,
                              priceZar: zar,
                              priceCents: zar != null && Number.isFinite(zar) ? Math.round(zar * 100) : null,
                              active: true,
                            });
                          }}
                        />
                      </label>
                    ) : null}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
