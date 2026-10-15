import { useEffect, useState } from "react";
import {
  Check,
  FileText,
  Globe,
  Plus,
  RefreshCw,
  Search,
  Save,
  EyeOff,
} from "lucide-react";
import type { Brand, CollectionItem } from "@/lib/catalogue";
import type { UsaPage } from "@/lib/usa";
import { normalizeSearch } from "@/lib/catalogue";
import { money, parseZar } from "@/lib/money";
import { configuratorStepKeys, configuratorStepLabels } from "@/lib/sellable-catalogue";
import { HotspotBannerFields } from "@/components/hotspot-banner";
import { PhotoUploadButton } from "@/components/photo-upload";
import { COMING_SOON_ONLY } from "@/lib/coming-soon-gate";
import { safeMedia } from "@/lib/cms-media";
import {
  HOTSPOT_BANNER_HEIGHT,
  HOTSPOT_BANNER_WIDTH,
  type HotspotBanner,
} from "@/lib/hotspot-banner";
import type {
  ContentKind,
  ContentRecord,
  ContentWorkspace,
  Special,
  ConfiguratorGroup,
  ConfiguratorOption,
  Article,
  SitePage,
} from "@/lib/content-types";

type Section = "brand" | "collection" | "special" | "configurator" | "article" | "page" | "banner";
const sectionOf = (kind: ContentKind): Section =>
  kind === "configurator-group" || kind === "configurator-option"
    ? "configurator"
    : kind === "hotspot-banner"
      ? "banner"
      : kind;
const kindLabel = (kind: ContentKind) =>
  kind === "brand"
    ? "brand"
    : kind === "collection"
      ? "collection page"
      : kind === "special"
        ? "special"
        : kind === "article"
          ? "news article"
          : kind === "page"
            ? "site page"
          : kind === "hotspot-banner"
            ? "hotspot banner"
          : kind === "configurator-group"
            ? "configurator group"
            : "configurator option";

async function contentRequest(payload?: unknown) {
  const response = await fetch("/api/content", {
    method: payload ? "POST" : "GET",
    headers: payload ? { "Content-Type": "application/json" } : undefined,
    body: payload ? JSON.stringify(payload) : undefined,
    cache: "no-store",
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Content is temporarily unavailable. Please try again.");
  return result;
}

function emptyRecord(kind: ContentKind, draft: ContentRecord["draft"]): ContentRecord {
  return { kind, slug: "", revision: 0, visible: false, hasDraft: true, updatedAt: "", draft };
}

function newRecord(kind: ContentKind): ContentRecord {
  if (kind === "brand")
    return emptyRecord(kind, {
      slug: "",
      name: "",
      shortName: "",
      origin: "",
      categories: ["Accessories"],
      description: "",
      headline: "",
      story: [""],
      logo: "",
      logoDark: false,
      logoWidth: 800,
      logoHeight: 400,
      sources: [],
      relationship: "associated",
      sortOrder: 200,
      heroImage: "",
      heroAlt: "",
      heroFit: "cover",
      gallery: [
        { src: "", caption: "" },
        { src: "", caption: "" },
        { src: "", caption: "" },
        { src: "", caption: "" },
        { src: "", caption: "" },
      ],
      films: [],
    });
  if (kind === "collection")
    return emptyRecord(kind, {
      slug: "",
      name: "",
      brand: "",
      brandSlug: "",
      category: "Accessories",
      image: "",
      width: 1600,
      height: 900,
      description: "",
      editorial: "",
      imageAlt: "",
      imageKind: "product",
      imageDark: false,
      sku: "",
      source: "",
    });
  if (kind === "special")
    return emptyRecord(kind, {
      slug: "",
      name: "",
      description: "",
      summary: "",
      priceCents: 0,
      currency: "ZAR",
      active: true,
      sortOrder: 100,
      sku: "",
      image: "",
      highlights: [],
      terms: "",
    });
  if (kind === "configurator-group")
    return emptyRecord(kind, {
      slug: "",
      name: "",
      description: "",
      stepKey: "stock",
      selection: "single",
      sortOrder: 10,
      active: true,
      helpText: "",
    });
  if (kind === "hotspot-banner")
    return emptyRecord(kind, {
      slug: "",
      name: "",
      artwork: "",
      width: HOTSPOT_BANNER_WIDTH,
      height: HOTSPOT_BANNER_HEIGHT,
      active: true,
      sortOrder: 10,
      pins: [],
    });
  if (kind === "article")
    return emptyRecord(kind, {
      slug: "",
      name: "",
      description: "",
      body: "",
      publishedAt: new Date().toISOString().slice(0, 10),
      seoTitle: "",
      seoDescription: "",
      image: "",
    });
  if (kind === "page")
    return emptyRecord(kind, {
      slug: "home",
      name: "Homepage",
      heroEyebrow: "CUSTOM NATION · SOUTH AFRICA",
      heroTitleLine1: "BUILD ON",
      heroTitleLine2: "ELITE FOUNDATIONS.",
      heroBody: "From Hardy in New Zealand to VOERE in Austria.\nExclusive partnerships. A South African identity.",
      brandsEyebrow: "01 / OUR BRANDS",
      brandsTitle: "MEET THE BRANDS.",
      brandsSubtitle: "EXPLORE THEIR STORIES.",
      brandsIntro: "Get to know our exclusive partners. Choose a brand to explore its story and collection.",
      experienceEyebrow: "THE TRADE",
      experienceTitle: "KNOW WHERE YOU STAND.",
      experienceBody1: "",
      experienceBody2: "",
      usaEyebrow: "SA → USA",
      usaTitle: "THE RULEBOOK",
      usaSubtitle: "IS OPEN.",
      usaBody: "",
      closingEyebrow: "AFRICAN ROOTS. AN INTERNATIONAL CONVERSATION.",
    });
  return emptyRecord(kind, {
    slug: "",
    name: "",
    description: "",
    groupSlug: "",
    parentSlug: "",
    stepKey: "stock",
    priceCents: 0,
    currency: "ZAR",
    active: true,
    sortOrder: 10,
    sku: "",
    specFamily: "",
    clearsContour: false,
    image: "",
  });
}

function recordName(record: ContentRecord) {
  return "name" in record.draft ? record.draft.name : record.slug;
}
function stepLabel(key: string) {
  return (configuratorStepLabels as Record<string, string>)[key] ?? key;
}
function recordMeta(record: ContentRecord) {
  if (record.kind === "brand") {
    const brand = record.draft as Brand;
    return brand.relationship === "exclusive" ? "Our Brands · Exclusive partner" : "Associated Brands";
  }
  if (record.kind === "collection") return (record.draft as CollectionItem).category;
  if (record.kind === "special") {
    const special = record.draft as Special;
    return special.priceCents ? `Special · ${money(special.priceCents)}` : "Special · price pending";
  }
  if (record.kind === "article") {
    const article = record.draft as Article;
    return article.publishedAt ? `News · ${article.publishedAt}` : "News article";
  }
  if (record.kind === "hotspot-banner") {
    const banner = record.draft as HotspotBanner;
    return `Hotspot banner · ${banner.width}×${banner.height} · ${banner.pins.length} pin${banner.pins.length === 1 ? "" : "s"}`;
  }
  if (record.kind === "page") {
    const page = record.draft as SitePage | UsaPage;
    return page.slug === "usa" ? "Site page · SA–USA pipeline" : "Site page · homepage copy";
  }
  if (record.kind === "configurator-group") {
    const group = record.draft as ConfiguratorGroup;
    return `${stepLabel(group.stepKey)} · group`;
  }
  const option = record.draft as ConfiguratorOption;
  return `${stepLabel(option.stepKey)}${option.priceCents ? ` · ${money(option.priceCents)}` : " · price pending"}`;
}
function recordImage(record: ContentRecord) {
  if (record.kind === "brand") return (record.draft as Brand).logo;
  if (record.kind === "collection") return (record.draft as CollectionItem).image;
  if (record.kind === "special") return (record.draft as Special).image;
  if (record.kind === "article") return (record.draft as Article).image;
  if (record.kind === "hotspot-banner") return (record.draft as HotspotBanner).artwork;
  if (record.kind === "configurator-option") return (record.draft as ConfiguratorOption).image;
  return "";
}

function MediaPreview({src,alt}: {src:string;alt:string}) {
  const [failed,setFailed] = useState("");
  if (!src) return null;
  if (!safeMedia(src)) return <small role="alert">Use an /images/ path or a complete HTTPS image URL.</small>;
  if (failed === src) return <small role="alert">Image could not load. Check the address and access permissions.</small>;
  return <img src={src} alt={alt} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(src)} />;
}

export function ContentManager() {
  const [data, setData] = useState<ContentWorkspace | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [section, setSection] = useState<Section>("page");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<ContentRecord | null>(null);
  const [notice, setNotice] = useState("");

  async function load() {
    setError("");
    setLoading(true);
    try {
      setData(await contentRequest());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void load();
  }, []);

  if (!data)
    return (
      <div>
        {loading ? (
          <div className="loading-panel">
            <div className="loading-mark" />
            Opening website content…
          </div>
        ) : (
          <div className="notice error" role="alert">
            {error}
            <button className="text-link" type="button" onClick={() => void load()}>
              Try again <RefreshCw size={16} />
            </button>
          </div>
        )}
      </div>
    );

  const records = data.records
    .filter((r) => sectionOf(r.kind) === section && normalizeSearch(`${recordName(r)} ${r.slug}`).includes(normalizeSearch(query)))
    .sort((a, b) => {
      if (section === "brand")
        return (a.draft as Brand).sortOrder - (b.draft as Brand).sortOrder || recordName(a).localeCompare(recordName(b));
      if (section === "configurator") {
        const rank = (r: ContentRecord) => (r.kind === "configurator-group" ? 0 : 1);
        if (rank(a) !== rank(b)) return rank(a) - rank(b);
        const ao = Number("sortOrder" in a.draft ? a.draft.sortOrder : 0);
        const bo = Number("sortOrder" in b.draft ? b.draft.sortOrder : 0);
        return ao - bo || recordName(a).localeCompare(recordName(b));
      }
      if (section === "special")
        return (a.draft as Special).sortOrder - (b.draft as Special).sortOrder || recordName(a).localeCompare(recordName(b));
      if (section === "banner")
        return (a.draft as HotspotBanner).sortOrder - (b.draft as HotspotBanner).sortOrder || recordName(a).localeCompare(recordName(b));
      return recordName(a).localeCompare(recordName(b));
    });
  const exclusive = data.records.filter((r) => r.kind === "brand" && r.visible && (r.draft as Brand).relationship === "exclusive").length;

  return (
    <section className="content-manager">
      {COMING_SOON_ONLY && <p className="field-help">Publishing updates the saved page content. The public website remains on Coming Soon until launch.</p>}
      <div className="cms-overview">
        <div>
          <strong>{exclusive}</strong>
          <span>Exclusive partners</span>
        </div>
        <div>
          <strong>{data.records.filter((r) => r.kind === "brand" && r.visible).length - exclusive}</strong>
          <span>Associated brands</span>
        </div>
        <div>
          <strong>{data.records.filter((r) => r.kind === "article" && r.visible).length}</strong>
          <span>Published articles</span>
        </div>
        <div>
          <strong>{data.records.filter((r) => r.hasDraft).length}</strong>
          <span>Drafts to review</span>
        </div>
      </div>
      <div className="cms-toolbar">
        <div className="cms-tabs" role="tablist">
          {(["page", "banner", "brand", "collection", "special", "article", "configurator"] as Section[]).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              className={section === id ? "selected" : ""}
              onClick={() => {
                setSection(id);
                setQuery("");
              }}
            >
              {id === "page"
                ? "Pages"
                : id === "banner"
                  ? "Hotspot banner"
                : id === "brand"
                ? "Brands"
                : id === "collection"
                  ? "Products"
                  : id === "special"
                    ? "Specials"
                    : id === "article"
                      ? "News"
                      : "Configurator"}
            </button>
          ))}
        </div>
        {section === "configurator" ? (
          <div className="cms-add-row">
            <button className="button red small" type="button" onClick={() => setEditor(newRecord("configurator-group"))}>
              <Plus size={16} />
              Add group
            </button>
            <button className="button outline small" type="button" onClick={() => setEditor(newRecord("configurator-option"))}>
              <Plus size={16} />
              Add option
            </button>
          </div>
        ) : section === "page" ? null : section === "article" ? (
          <div className="cms-add-row">
            <NotionImportButton onImported={() => void load()} />
            <button className="button red small" type="button" onClick={() => setEditor(newRecord("article"))}>
              <Plus size={16} />
              Add article
            </button>
          </div>
        ) : (
          <button className="button red small" type="button" onClick={() => setEditor(newRecord(section === "banner" ? "hotspot-banner" : section))}>
            <Plus size={16} />
            Add {section === "brand" ? "brand" : section === "collection" ? "product" : section === "article" ? "article" : section === "banner" ? "banner" : "special"}
          </button>
        )}
      </div>
      <label className="range-search cms-search">
        <Search size={18} />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            section === "brand"
              ? "Find a brand…"
              : section === "collection"
                ? "Find a product…"
                : section === "special"
                  ? "Find a special…"
                  : section === "article"
                    ? "Find an article…"
                    : section === "page"
                      ? "Find a page…"
                      : "Find a configurator entry…"
          }
          aria-label="Find website content"
        />
      </label>
      {section === "page" && (
        <p className="field-help cms-specials-note">
          Publish homepage or SA–USA copy to change the public pages. Layout and colours stay as they are.
        </p>
      )}
      {section === "brand" && (
        <p className="field-help cms-specials-note">
          Exclusive partners each get a full public page. Associated brands stay off the public site. Change Brand group to move a manufacturer between those groups.
        </p>
      )}
      {section === "collection" && (
        <p className="field-help cms-specials-note">
          Product entries are for information only and cannot be bought online. Save a draft, then publish it to update the website.
        </p>
      )}
      {section === "special" && (
        <p className="field-help cms-specials-note">
          Published active specials appear on the public Specials page. Drafts stay off the public site. Leave the price at 0 when there is no approved price.
        </p>
      )}
      {section === "banner" && (
        <p className="field-help cms-specials-note">
          One standard canvas: 1600×500. Choose artwork, drop pins, and set each label. Publish an active banner to show it on the homepage.
        </p>
      )}
      {section === "article" && (
        <p className="field-help cms-specials-note">
          Save drafts and publish news articles here. While the site shows Coming Soon, the public News page stays closed. After launch the homepage shows the latest three articles and the News page shows the rest. Drafts stay off the public site.
        </p>
      )}
      {section === "configurator" && (
        <p className="field-help cms-specials-note">
          Add the six groups first (stock, barrel brand, stainless specification, carbon add-on, trigger, case), then add options. Publish each group before its options.
        </p>
      )}
      {notice && (
        <div className="notice success" role="status">
          {notice}
        </div>
      )}
      {error && (
        <div className="notice error" role="alert">
          {error}
        </div>
      )}
      <div className="cms-records">
        {records.map((record) => {
          const image = recordImage(record);
          return (
            <button key={`${record.kind}:${record.slug}`} className="cms-record" type="button" onClick={() => setEditor(record)}>
              <span className="cms-record-image">{image ? <MediaPreview src={image} alt="" /> : <FileText size={24} />}</span>
              <span className="cms-record-copy">
                <strong>{recordName(record)}</strong>
                <small>{recordMeta(record)}</small>
              </span>
              <span className={`badge ${record.hasDraft ? "warm" : "neutral"}`}>
                {record.visible ? (record.hasDraft ? "Published · draft changes" : "Published") : "Unpublished draft"}
              </span>
            </button>
          );
        })}
      </div>
      {!records.length && (
        <div className="empty-state">
          <FileText />
          <h3>No matching entries.</h3>
          <p>Clear the search or add a new entry.</p>
        </div>
      )}
      {editor && (
        <ContentEditor
          record={editor}
          records={data.records}
          onClose={() => setEditor(null)}
          onSaved={async (message) => {
            setNotice(message);
            await load();
          }}
        />
      )}
    </section>
  );
}

function ContentEditor({
  record,
  records,
  onClose,
  onSaved,
}: {
  record: ContentRecord;
  records: ContentRecord[];
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(record.draft);
  const [revision, setRevision] = useState(record.revision);
  const [slug, setSlug] = useState(record.slug);
  const [saved, setSaved] = useState(JSON.stringify(record.draft));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(record.visible);
  const [manualSlug, setManualSlug] = useState(!!record.slug);
  const brand = draft as Brand;
  const item = draft as CollectionItem;
  const special = draft as Special;
  const article = draft as Article;
  const page = draft as SitePage;
  const usaPage = draft as UsaPage;
  const group = draft as ConfiguratorGroup;
  const option = draft as ConfiguratorOption;
  const banner = draft as HotspotBanner;
  const isBrand = record.kind === "brand";
  const isBanner = record.kind === "hotspot-banner";
  const isCollection = record.kind === "collection";
  const isSpecial = record.kind === "special";
  const isArticle = record.kind === "article";
  const isPage = record.kind === "page";
  const isUsaPage = isPage && draft.slug === "usa";
  const isGroup = record.kind === "configurator-group";
  const isOption = record.kind === "configurator-option";
  const dirty = JSON.stringify(draft) !== saved;
  const brandRecords = records.filter((r) => r.kind === "brand");
  const groupRecords = records.filter((r) => r.kind === "configurator-group");
  const optionRecords = records.filter((r) => r.kind === "configurator-option" && r.slug !== draft.slug);
  const patch = (value: Record<string, unknown>) => {
    setDraft((previous) => ({ ...previous, ...value }));
    setMessage("");
  };
  function nameChange(value: string) {
    patch({
      name: value,
      ...(!manualSlug && !slug ? { slug: normalizeSearch(value).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") } : {}),
      ...(isBrand && !record.slug && !(draft as Brand).shortName ? { shortName: value } : {}),
    });
  }
  async function save(action: "save" | "publish" | "unpublish") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      let current = revision;
      if (action !== "unpublish" || revision === 0 || dirty) {
        const result = await contentRequest({
          action: "save",
          kind: record.kind,
          slug: draft.slug,
          revision: current,
          create: !record.slug && !slug,
          content: record.kind === "hotspot-banner" ? { ...draft, width: HOTSPOT_BANNER_WIDTH, height: HOTSPOT_BANNER_HEIGHT } : draft,
        });
        current = result.revision;
        setRevision(current);
        setSlug(draft.slug);
        setSaved(JSON.stringify(draft));
      }
      if (action !== "save") {
        const result = await contentRequest({ action, kind: record.kind, slug: draft.slug, revision: current });
        setRevision(result.revision);
        setVisible(action === "publish");
      }
      const next =
        action === "save"
          ? "Draft saved. The published page has not changed."
          : action === "publish"
            ? "Published. The website now uses this content."
            : "Unpublished. The draft is retained for later use.";
      setMessage(next);
      await onSaved(next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cms-editor-overlay" role="presentation" onClick={() => !busy && (dirty ? window.confirm("Discard unsaved changes?") && onClose() : onClose())}>
      <div className="cms-editor" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="cms-editor-head">
          <div>
            <div className="eyebrow">WEBSITE CONTENT</div>
            <h2>{record.slug ? `Edit ${recordName(record)}` : `Add a ${kindLabel(record.kind)}`}</h2>
          </div>
          <button className="text-link" type="button" disabled={busy} onClick={() => (dirty ? window.confirm("Discard unsaved changes?") && onClose() : onClose())}>
            Close
          </button>
        </div>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            void save("save");
          }}
        >
          <div className="cms-editor-columns">
            <div className="form-grid">
              <label className="field full">
                Name
                <input value={draft.name} onChange={(e) => nameChange(e.target.value)} maxLength={120} required />
              </label>
              <label className="field full">
                Page address
                <input
                  value={draft.slug}
                  onChange={(e) => {
                    setManualSlug(true);
                    patch({ slug: e.target.value });
                  }}
                  disabled={!!slug}
                  required
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  maxLength={100}
                />
                <small className="field-help">{slug ? "Retained so existing links keep working." : "An address is created from the name."}</small>
              </label>
              {isBrand ? (
                <>
                  <label className="field">
                    Short name
                    <input value={brand.shortName} onChange={(e) => patch({ shortName: e.target.value })} maxLength={40} required />
                  </label>
                  <label className="field">
                    Country of origin
                    <input value={brand.origin} onChange={(e) => patch({ origin: e.target.value })} maxLength={80} required />
                  </label>
                  <label className="field">
                    Brand group
                    <select value={brand.relationship} onChange={(e) => patch({ relationship: e.target.value })}>
                      <option value="exclusive">Our Brands · Exclusive partner</option>
                      <option value="associated">Associated Brands</option>
                    </select>
                    <small className="field-help">Exclusive partners use one brand page: introduction, manufacturer story, photography, films, collection, and warranty if we have it. Empty slots stay off the page until content is added. Associated brands are not given a public page.</small>
                  </label>
                  <label className="field">
                    Display order
                    <input type="number" min={0} max={9999} value={brand.sortOrder} onChange={(e) => patch({ sortOrder: Number(e.target.value) })} />
                  </label>
                  <label className="field full">
                    Categories
                    <input value={brand.categories.join(", ")} onChange={(e) => patch({ categories: e.target.value.split(",").map((x) => x.trim()) })} required />
                  </label>
                </>
              ) : isCollection ? (
                <>
                  <label className="field">
                    Brand
                    <select
                      value={item.brandSlug}
                      onChange={(e) => {
                        const selected = brandRecords.find((b) => b.slug === e.target.value)?.draft as Brand;
                        patch({ brandSlug: e.target.value, brand: selected?.shortName || "" });
                      }}
                      required
                    >
                      <option value="">Choose a brand</option>
                      {brandRecords.map((b) => (
                        <option key={b.slug} value={b.slug}>
                          {b.draft.name}
                          {b.visible ? "" : " · unpublished"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Category
                    <input value={item.category} onChange={(e) => patch({ category: e.target.value })} maxLength={60} required />
                  </label>
                  <label className="field">
                    SKU
                    <input value={item.sku || ""} onChange={(e) => patch({ sku: e.target.value })} maxLength={80} />
                  </label>
                  {item.source === "us-api" ? (
                    <p className="field-help full">Arrived from the US product feed as a draft. Publish only when the desk has checked it.</p>
                  ) : null}
                </>
              ) : isBanner ? (
                <HotspotBannerFields
                  banner={banner}
                  onChange={(value) => patch({ ...value, width: HOTSPOT_BANNER_WIDTH, height: HOTSPOT_BANNER_HEIGHT })}
                />
              ) : isSpecial ? (
                <>
                  <PriceInput cents={special.priceCents} onChange={(value) => patch({ priceCents: value, currency: "ZAR" })} />
                  <label className="field">
                    Display order
                    <input type="number" min={0} max={9999} value={special.sortOrder} onChange={(e) => patch({ sortOrder: Number(e.target.value) })} />
                  </label>
                  <label className="field">
                    SKU
                    <input value={special.sku} onChange={(e) => patch({ sku: e.target.value })} maxLength={60} />
                  </label>
                  <label className="cms-switch">
                    <input type="checkbox" checked={special.active} onChange={(e) => patch({ active: e.target.checked })} />
                    <span>Active in the published catalogue</span>
                  </label>
                </>
              ) : isArticle ? (
                <>
                  <label className="field">
                    Publish date
                    <input type="date" value={article.publishedAt} onChange={(e) => patch({ publishedAt: e.target.value })} required />
                  </label>
                  <label className="field full">
                    Search title
                    <input
                      value={article.seoTitle}
                      onChange={(e) => patch({ seoTitle: e.target.value })}
                      maxLength={70}
                      placeholder="Shown in Google. Keep it under 60 characters."
                    />
                  </label>
                  <label className="field full">
                    Search description
                    <textarea
                      value={article.seoDescription}
                      onChange={(e) => patch({ seoDescription: e.target.value })}
                      rows={3}
                      maxLength={160}
                      placeholder="One sentence for search results."
                    />
                  </label>
                </>
              ) : isUsaPage ? (
                <>
                  <label className="field">Eyebrow<input value={usaPage.heroEyebrow} onChange={(e) => patch({ heroEyebrow: e.target.value })} maxLength={40} /></label>
                  <label className="field full">Page title<input value={usaPage.heroTitle} onChange={(e) => patch({ heroTitle: e.target.value })} maxLength={80} /></label>
                  <label className="field full">Introduction<textarea value={usaPage.heroBody} onChange={(e) => patch({ heroBody: e.target.value })} rows={4} maxLength={800} /></label>
                  <p className="field-help full">The path — add a step for each stage. Leave steps empty if this block is not ready.</p>
                  <label className="field">Path eyebrow<input value={usaPage.pathEyebrow} onChange={(e) => patch({ pathEyebrow: e.target.value })} maxLength={40} /></label>
                  <label className="field">Path title<input value={usaPage.pathTitle} onChange={(e) => patch({ pathTitle: e.target.value })} maxLength={80} /></label>
                  <label className="field">Path subtitle<input value={usaPage.pathSubtitle} onChange={(e) => patch({ pathSubtitle: e.target.value })} maxLength={80} /></label>
                  <label className="field full">Path introduction<textarea value={usaPage.pathIntro} onChange={(e) => patch({ pathIntro: e.target.value })} rows={3} maxLength={800} /></label>
                  <div className="field full">
                    <strong>Steps</strong>
                    {(usaPage.steps ?? []).map((step, index) => (
                      <div className="cms-repeat-row cms-film-row" key={`step-${index}`}>
                        <input value={step.title} onChange={(e) => {
                          const steps = [...(usaPage.steps ?? [])];
                          steps[index] = { ...step, title: e.target.value };
                          patch({ steps });
                        }} placeholder="Title" maxLength={120} />
                        <input value={step.body} onChange={(e) => {
                          const steps = [...(usaPage.steps ?? [])];
                          steps[index] = { ...step, body: e.target.value };
                          patch({ steps });
                        }} placeholder="Copy" maxLength={400} />
                        <input value={step.status} onChange={(e) => {
                          const steps = [...(usaPage.steps ?? [])];
                          steps[index] = { ...step, status: e.target.value };
                          patch({ steps });
                        }} placeholder="Status label (optional)" maxLength={60} />
                        <button className="text-link" type="button" onClick={() => patch({ steps: (usaPage.steps ?? []).filter((_, i) => i !== index) })}>Remove</button>
                      </div>
                    ))}
                    <button className="text-link" type="button" onClick={() => patch({ steps: [...(usaPage.steps ?? []), { title: "", body: "", status: "" }] })}>
                      <Plus size={16} /> Add a step
                    </button>
                  </div>
                  <p className="field-help full">Landed cost cards are optional. Add none if this block should stay empty.</p>
                  <label className="field">Cost eyebrow<input value={usaPage.quoteEyebrow} onChange={(e) => patch({ quoteEyebrow: e.target.value })} maxLength={40} /></label>
                  <label className="field">Cost title<input value={usaPage.quoteTitle} onChange={(e) => patch({ quoteTitle: e.target.value })} maxLength={80} /></label>
                  <label className="field">Cost subtitle<input value={usaPage.quoteSubtitle} onChange={(e) => patch({ quoteSubtitle: e.target.value })} maxLength={80} /></label>
                  <label className="field full">Cost introduction<textarea value={usaPage.quoteIntro} onChange={(e) => patch({ quoteIntro: e.target.value })} rows={3} maxLength={800} /></label>
                  <div className="field full">
                    <strong>Landed-cost cards</strong>
                    {(usaPage.quotes ?? []).map((card, index) => (
                      <div className="cms-repeat-row cms-film-row" key={`quote-${index}`}>
                        <input value={card.label} onChange={(e) => {
                          const quotes = [...(usaPage.quotes ?? [])];
                          quotes[index] = { ...card, label: e.target.value };
                          patch({ quotes });
                        }} placeholder="Label" maxLength={40} />
                        <input value={card.title} onChange={(e) => {
                          const quotes = [...(usaPage.quotes ?? [])];
                          quotes[index] = { ...card, title: e.target.value };
                          patch({ quotes });
                        }} placeholder="Title" maxLength={80} />
                        <input value={card.body} onChange={(e) => {
                          const quotes = [...(usaPage.quotes ?? [])];
                          quotes[index] = { ...card, body: e.target.value };
                          patch({ quotes });
                        }} placeholder="Copy" maxLength={400} />
                        <input value={card.hold} onChange={(e) => {
                          const quotes = [...(usaPage.quotes ?? [])];
                          quotes[index] = { ...card, hold: e.target.value };
                          patch({ quotes });
                        }} placeholder="Hold line (optional)" maxLength={40} />
                        <button className="text-link" type="button" onClick={() => patch({ quotes: (usaPage.quotes ?? []).filter((_, i) => i !== index) })}>Remove</button>
                      </div>
                    ))}
                    <button className="text-link" type="button" onClick={() => patch({ quotes: [...(usaPage.quotes ?? []), { label: "", title: "", body: "", hold: "" }] })}>
                      <Plus size={16} /> Add a card
                    </button>
                  </div>
                  <label className="field">Slots eyebrow<input value={usaPage.slotsEyebrow} onChange={(e) => patch({ slotsEyebrow: e.target.value })} maxLength={40} /></label>
                  <label className="field">Slots title<input value={usaPage.slotsTitle} onChange={(e) => patch({ slotsTitle: e.target.value })} maxLength={80} /></label>
                  <label className="field">Slots subtitle<input value={usaPage.slotsSubtitle} onChange={(e) => patch({ slotsSubtitle: e.target.value })} maxLength={80} /></label>
                  <label className="field full">Slots introduction<textarea value={usaPage.slotsIntro} onChange={(e) => patch({ slotsIntro: e.target.value })} rows={3} maxLength={800} /></label>
                  <label className="field">Empty product slots
                    <input type="number" min={0} max={12} value={usaPage.slotCount} onChange={(e) => patch({ slotCount: Number(e.target.value) })} />
                    <small className="field-help">Set to 0 to hide the slots.</small>
                  </label>
                  <label className="field">Contact eyebrow<input value={usaPage.contactEyebrow} onChange={(e) => patch({ contactEyebrow: e.target.value })} maxLength={40} /></label>
                  <label className="field">Contact title<input value={usaPage.contactTitle} onChange={(e) => patch({ contactTitle: e.target.value })} maxLength={80} /></label>
                  <label className="field">Contact subtitle<input value={usaPage.contactSubtitle} onChange={(e) => patch({ contactSubtitle: e.target.value })} maxLength={80} /></label>
                  <label className="field full">Contact copy<textarea value={usaPage.contactIntro} onChange={(e) => patch({ contactIntro: e.target.value })} rows={4} maxLength={800} /></label>
                </>
              ) : isPage ? (
                <>
                  <label className="field full">Hero eyebrow<input value={page.heroEyebrow} onChange={(e) => patch({ heroEyebrow: e.target.value })} maxLength={80} /></label>
                  <label className="field">Hero title line 1<input value={page.heroTitleLine1} onChange={(e) => patch({ heroTitleLine1: e.target.value })} maxLength={40} /></label>
                  <label className="field">Hero title line 2<input value={page.heroTitleLine2} onChange={(e) => patch({ heroTitleLine2: e.target.value })} maxLength={40} /></label>
                  <label className="field full">Hero body<textarea value={page.heroBody} onChange={(e) => patch({ heroBody: e.target.value })} rows={3} maxLength={400} /></label>
                  <label className="field">Brands eyebrow<input value={page.brandsEyebrow} onChange={(e) => patch({ brandsEyebrow: e.target.value })} maxLength={40} /></label>
                  <label className="field">Brands title<input value={page.brandsTitle} onChange={(e) => patch({ brandsTitle: e.target.value })} maxLength={40} /></label>
                  <label className="field full">Brands subtitle<input value={page.brandsSubtitle} onChange={(e) => patch({ brandsSubtitle: e.target.value })} maxLength={80} /></label>
                  <label className="field full">Brands intro<textarea value={page.brandsIntro} onChange={(e) => patch({ brandsIntro: e.target.value })} rows={3} maxLength={400} /></label>
                  <small className="field-help full">Use {"{count}"} where the number of exclusive partners should appear.</small>
                  <label className="field">Experience eyebrow<input value={page.experienceEyebrow} onChange={(e) => patch({ experienceEyebrow: e.target.value })} maxLength={40} /></label>
                  <label className="field full">Experience title<textarea value={page.experienceTitle} onChange={(e) => patch({ experienceTitle: e.target.value })} rows={2} maxLength={80} /></label>
                  <label className="field full">Client experience<textarea value={page.experienceBody1} onChange={(e) => patch({ experienceBody1: e.target.value })} rows={4} maxLength={1200} /></label>
                  <label className="field full">Portal line<textarea value={page.experienceBody2} onChange={(e) => patch({ experienceBody2: e.target.value })} rows={3} maxLength={600} /></label>
                  <label className="field">SA–USA eyebrow<input value={page.usaEyebrow} onChange={(e) => patch({ usaEyebrow: e.target.value })} maxLength={40} /></label>
                  <label className="field">SA–USA title<input value={page.usaTitle} onChange={(e) => patch({ usaTitle: e.target.value })} maxLength={40} /></label>
                  <label className="field">SA–USA subtitle<input value={page.usaSubtitle} onChange={(e) => patch({ usaSubtitle: e.target.value })} maxLength={40} /></label>
                  <label className="field full">SA–USA copy<textarea value={page.usaBody} onChange={(e) => patch({ usaBody: e.target.value })} rows={5} maxLength={1200} /></label>
                  <label className="field full">Let’s talk line<input value={page.closingEyebrow} onChange={(e) => patch({ closingEyebrow: e.target.value })} maxLength={120} /></label>
                </>
              ) : isGroup ? (
                <>
                  <label className="field">
                    Configurator step
                    <select value={group.stepKey} onChange={(e) => patch({ stepKey: e.target.value })}>
                      {configuratorStepKeys.map((key) => (
                        <option key={key} value={key}>
                          {stepLabel(key)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Selection
                    <select value={group.selection} onChange={(e) => patch({ selection: e.target.value })}>
                      <option value="single">One choice</option>
                      <option value="optional">Optional add-on</option>
                    </select>
                  </label>
                  <label className="field">
                    Display order
                    <input type="number" min={0} max={9999} value={group.sortOrder} onChange={(e) => patch({ sortOrder: Number(e.target.value) })} />
                  </label>
                  <label className="cms-switch">
                    <input type="checkbox" checked={group.active} onChange={(e) => patch({ active: e.target.checked })} />
                    <span>Active in the published catalogue</span>
                  </label>
                </>
              ) : (
                <>
                  <label className="field">
                    Group
                    <select
                      value={option.groupSlug}
                      onChange={(e) => {
                        const selected = groupRecords.find((g) => g.slug === e.target.value)?.draft as ConfiguratorGroup | undefined;
                        patch({ groupSlug: e.target.value, ...(selected ? { stepKey: selected.stepKey } : {}) });
                      }}
                      required
                    >
                      <option value="">Choose a group</option>
                      {groupRecords.map((g) => (
                        <option key={g.slug} value={g.slug}>
                          {(g.draft as ConfiguratorGroup).name}
                          {g.visible ? "" : " · unpublished"}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Parent option
                    <select value={option.parentSlug || "none"} onChange={(e) => patch({ parentSlug: e.target.value === "none" ? "" : e.target.value })}>
                      <option value="none">None</option>
                      {optionRecords
                        .filter((o) => !option.groupSlug || (o.draft as ConfiguratorOption).groupSlug === option.groupSlug)
                        .map((o) => (
                          <option key={o.slug} value={o.slug}>
                            {(o.draft as ConfiguratorOption).name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className="field">
                    Configurator step
                    <select value={option.stepKey} onChange={(e) => patch({ stepKey: e.target.value })}>
                      {configuratorStepKeys.map((key) => (
                        <option key={key} value={key}>
                          {stepLabel(key)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <PriceInput cents={option.priceCents} onChange={(value) => patch({ priceCents: value, currency: "ZAR" })} />
                  <label className="field">
                    SKU
                    <input value={option.sku} onChange={(e) => patch({ sku: e.target.value })} maxLength={60} />
                  </label>
                  <label className="field">
                    Display order
                    <input type="number" min={0} max={9999} value={option.sortOrder} onChange={(e) => patch({ sortOrder: Number(e.target.value) })} />
                  </label>
                  <label className="field">
                    Specification family
                    <select value={option.specFamily || "none"} onChange={(e) => patch({ specFamily: e.target.value === "none" ? "" : e.target.value })}>
                      <option value="none">Not specified</option>
                      <option value="rimfire">Rimfire</option>
                      <option value="centrefire">Centrefire</option>
                    </select>
                  </label>
                  <label className="cms-switch full">
                    <input type="checkbox" checked={option.clearsContour} onChange={(e) => patch({ clearsContour: e.target.checked })} />
                    <span>Clears contour when selected</span>
                  </label>
                  <label className="cms-switch full">
                    <input type="checkbox" checked={option.active} onChange={(e) => patch({ active: e.target.checked })} />
                    <span>Active in the published catalogue</span>
                  </label>
                </>
              )}
              {!isPage && !isBanner && (
              <label className="field full">
                {isBrand ? "Short introduction" : isSpecial ? "Package description" : isArticle ? "Short excerpt" : "Description"}
                <textarea value={"description" in draft ? draft.description : ""} onChange={(e) => patch({ description: e.target.value })} required={isBrand || isCollection || isSpecial || isArticle} rows={4} />
              </label>
              )}
              {isBrand ? (
                <>
                  <label className="field full">
                    Brand page headline
                    <input value={brand.headline} onChange={(e) => patch({ headline: e.target.value })} maxLength={130} required />
                  </label>
                  <label className="field full">
                    Brand story
                    <textarea value={brand.story.join("\n\n")} onChange={(e) => patch({ story: e.target.value.split("\n\n") })} required rows={8} />
                    <small className="field-help">Leave a blank line between paragraphs.</small>
                  </label>
                  <label className="field full">
                    Hero photograph
                    <input value={brand.heroImage || ""} onChange={(e) => patch({ heroImage: e.target.value })} maxLength={1500} />
                    <small className="field-help">Use an existing /images/ path or a complete HTTPS URL. Leave empty to omit the photo.</small>
                    <MediaPreview src={brand.heroImage || ""} alt={brand.heroAlt || "Hero preview"} />
                  </label>
                  <label className="field">
                    Hero caption
                    <input value={brand.heroAlt || ""} onChange={(e) => patch({ heroAlt: e.target.value })} maxLength={160} />
                  </label>
                  <label className="field">
                    Hero crop
                    <select value={brand.heroFit || "cover"} onChange={(e) => patch({ heroFit: e.target.value })}>
                      <option value="cover">Photograph</option>
                      <option value="contain">Product</option>
                    </select>
                  </label>
                  <div className="field full">
                    <strong>Photography · five slots</strong>
                    <small className="field-help">Empty slots stay off the page. Products have their own tab.</small>
                    {Array.from({ length: 5 }, (_, index) => {
                      const photo = (brand.gallery ?? [])[index] ?? { src: "", caption: "" };
                      const setPhoto = (next: { src?: string; caption?: string }) => {
                        const gallery = Array.from({ length: 5 }, (__, i) => (brand.gallery ?? [])[i] ?? { src: "", caption: "" });
                        gallery[index] = { src: next.src ?? photo.src, caption: next.caption ?? photo.caption };
                        patch({ gallery });
                      };
                      return (
                        <div className="cms-repeat-row" key={`photo-${index}`}>
                          <input
                            value={photo.src}
                            onChange={(e) => setPhoto({ src: e.target.value })}
                            placeholder={`Photograph ${index + 1} image address`}
                            maxLength={1500}
                          />
                          <input
                            value={photo.caption}
                            onChange={(e) => setPhoto({ caption: e.target.value })}
                            placeholder="Caption"
                            maxLength={160}
                          />
                          <MediaPreview src={photo.src} alt={photo.caption || "Gallery preview"} />
                        </div>
                      );
                    })}
                  </div>
                  <div className="field full">
                    <strong>Film</strong>
                    <small className="field-help">Optional. Leave this empty and Film stays off the page. Add a line for each YouTube film.</small>
                    {(brand.films ?? []).map((film, index) => (
                      <div className="cms-repeat-row cms-film-row" key={`film-${index}`}>
                        <input
                          value={film.title}
                          onChange={(e) => {
                            const films = [...(brand.films ?? [])];
                            films[index] = { ...film, title: e.target.value };
                            patch({ films });
                          }}
                          placeholder="Title"
                          maxLength={120}
                        />
                        <input
                          value={film.url}
                          onChange={(e) => {
                            const films = [...(brand.films ?? [])];
                            films[index] = { ...film, url: e.target.value };
                            patch({ films });
                          }}
                          placeholder="YouTube address"
                          maxLength={1500}
                        />
                        <input
                          value={film.description}
                          onChange={(e) => {
                            const films = [...(brand.films ?? [])];
                            films[index] = { ...film, description: e.target.value };
                            patch({ films });
                          }}
                          placeholder="Short description"
                          maxLength={240}
                        />
                        <button
                          className="text-link"
                          type="button"
                          onClick={() => patch({ films: (brand.films ?? []).filter((_, i) => i !== index) })}
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                    <button
                      className="text-link"
                      type="button"
                      onClick={() => patch({ films: [...(brand.films ?? []), { title: "", url: "", description: "" }] })}
                    >
                      <Plus size={16} /> Add a film
                    </button>
                  </div>
                </>
              ) : isCollection ? (
                <label className="field full">
                  Additional editorial text
                  <textarea value={item.editorial || ""} onChange={(e) => patch({ editorial: e.target.value })} rows={5} />
                </label>
              ) : isBanner ? (
                <HotspotBannerFields
                  banner={banner}
                  onChange={(value) => patch({ ...value, width: HOTSPOT_BANNER_WIDTH, height: HOTSPOT_BANNER_HEIGHT })}
                />
              ) : isSpecial ? (
                <>
                  <label className="field full">
                    Short summary
                    <input value={special.summary} onChange={(e) => patch({ summary: e.target.value })} maxLength={280} />
                  </label>
                  <label className="field full">
                    Highlights
                    <input value={special.highlights.join(", ")} onChange={(e) => patch({ highlights: e.target.value.split(",").map((x) => x.trim()).filter(Boolean) })} />
                  </label>
                  <label className="field full">
                    Package terms
                    <textarea value={special.terms} onChange={(e) => patch({ terms: e.target.value })} rows={4} />
                  </label>
                </>
              ) : isArticle ? (
                <label className="field full">
                  Article
                  <textarea value={article.body} onChange={(e) => patch({ body: e.target.value })} required rows={16} />
                  <small className="field-help">
                    Leave a blank line between paragraphs. Start a line with <code>## </code> for a subheading, <code>- </code> for a bullet,
                    or <code>&gt; </code> for a pull quote. Use “Add photo to article” to place a photo where the text ends; you can move the
                    photo line anywhere and change the caption between the square brackets.
                  </small>
                  <PhotoUploadButton
                    label="Add photo to article"
                    onUploaded={(url) => {
                      // Append to the latest text, not the text captured when the upload started.
                      setDraft((previous) => ({
                        ...previous,
                        body: `${String((previous as Article).body || "").trimEnd()}\n\n![Photo caption](${url})\n`,
                      }));
                      setMessage("");
                    }}
                  />
                </label>
              ) : isGroup ? (
                <label className="field full">
                  Help text
                  <textarea value={group.helpText} onChange={(e) => patch({ helpText: e.target.value })} rows={3} />
                </label>
              ) : null}
              {!isBanner && (isBrand || isCollection || isSpecial || isOption || isArticle) && (
                <label className="field full">
                  {isBrand ? "Logo image address" : "Image address"}
                  <input
                    value={isBrand ? brand.logo : isCollection ? item.image : isSpecial ? special.image : isArticle ? article.image : option.image}
                    onChange={(e) => patch({ [isBrand ? "logo" : "image"]: e.target.value })}
                    maxLength={1500}
                  />
                  <small className="field-help">
                    Upload a photo, or use an existing /images/ path or a complete HTTPS image URL.
                    {isArticle ? " Article cover photos work best landscape, at least 1600 × 900." : ""}
                  </small>
                  <PhotoUploadButton onUploaded={(url) => patch({ [isBrand ? "logo" : "image"]: url })} />
                </label>
              )}
            </div>
            <aside className="cms-preview">
              <div className="eyebrow">DRAFT PREVIEW</div>
              {record.updatedBy && <p className="field-help">Revision {record.revision} · Last saved by {record.updatedBy} at {record.updatedAt}</p>}
              <div className={`cms-preview-image ${isBrand && brand.logoDark ? "dark-logo" : ""}`}>
                {recordImage({...record,draft}) ? <MediaPreview src={recordImage({...record,draft})} alt={draft.name} /> : <strong>{draft.name || "Content preview"}</strong>}
              </div>
              <small>{recordMeta({ ...record, draft })}</small>
              <h3>{draft.name || "Your title"}</h3>
              <p>{isBanner ? `${banner.pins.length} pins · ${HOTSPOT_BANNER_WIDTH}×${HOTSPOT_BANNER_HEIGHT}` : "description" in draft ? draft.description : page.heroBody || "Your introduction will appear here."}</p>
              {(isSpecial || isOption) && <p>{money(("priceCents" in draft ? draft.priceCents : 0) as number)}</p>}
            </aside>
          </div>
          <div className="cms-editor-footer">
            {error && (
              <div className="notice error" role="alert">
                {error}
              </div>
            )}
            {message && (
              <div className="notice success" role="status">
                {message}
              </div>
            )}
            <div className="cms-editor-actions">
              <button className="button outline" type="submit" disabled={busy}>
                <Save size={17} />
                {busy ? "Saving…" : "Save draft"}
              </button>
              <button className="button red" type="button" disabled={busy} onClick={() => void save("publish")}>
                <Globe size={17} />
                Publish
              </button>
              {visible && (
                <button className="text-link" type="button" disabled={busy} onClick={() => window.confirm("Unpublish this entry?") && void save("unpublish")}>
                  <EyeOff size={16} />
                  Unpublish
                </button>
              )}
              <button className="text-link" type="button" disabled={busy} onClick={() => (dirty ? window.confirm("Discard unsaved changes?") && onClose() : onClose())}>
                Done <Check size={16} />
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function PriceInput({ cents, onChange }: { cents: number; onChange: (value: number) => void }) {
  const [text, setText] = useState((cents / 100).toFixed(2));
  return (
    <label className="field">
      Price · ZAR
      <input
        value={text}
        inputMode="decimal"
        onChange={(e) => {
          const value = e.target.value;
          setText(value);
          try {
            onChange(parseZar(value));
          } catch {
            /* keep typing */
          }
        }}
      />
      <small className="field-help">Use 0.00 until an approved commercial price is entered.</small>
    </label>
  );
}

type NotionImportResult = {
  imported?: string[];
  waiting?: string[];
  queued?: string[];
  warnings?: { title: string; error: string }[];
  errors?: { title: string; error: string }[];
  error?: string;
};

/** Operations → News: pull Approved articles from Notion now instead of waiting for the half-hourly run. */
function NotionImportButton({ onImported }: { onImported: () => void }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function run() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/news/import", { method: "POST", credentials: "same-origin" });
      const result = (await response.json().catch(() => ({}))) as NotionImportResult;
      if (!response.ok) {
        setMessage(result.error || "The import could not run. Please try again.");
        return;
      }
      const parts = [
        result.imported?.length ? `Published ${result.imported.length}: ${result.imported.join(", ")}.` : "Nothing new to publish.",
        result.queued?.length ? `${result.queued.length} more due now: they go out on the next run, or press again in two minutes.` : "",
        result.waiting?.length ? `${result.waiting.length} approved for a later date.` : "",
        ...(result.warnings ?? []).map((e) => `${e.title}: ${e.error}`),
        ...(result.errors ?? []).map((e) => `${e.title}: ${e.error}`),
      ].filter(Boolean);
      setMessage(parts.join(" "));
      if (result.imported?.length) onImported();
    } catch {
      setMessage("The import could not run. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="cms-notion-import">
      <button className="button outline small" type="button" onClick={() => void run()} disabled={busy}>
        <RefreshCw size={16} />
        {busy ? "Importing…" : "Import from Notion"}
      </button>
      {message ? (
        <span className="field-help" role="status">
          {message}
        </span>
      ) : null}
    </span>
  );
}
