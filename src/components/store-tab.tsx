import { useEffect, useMemo, useState } from "react";
import { Image as ImageIcon, ShoppingBag } from "lucide-react";
import { PhotoUploadButton } from "@/components/photo-upload";
import { StoreOptionsEditor } from "@/components/store-options-editor";
import { NO_OPTIONS, type StoreOptions } from "@/lib/store-choices";
import {
  formatStorePrice,
  isSafeStoreImage,
  shelfLabel,
  slugify,
  STORE_DEFAULT_INTRO,
  STORE_LIMITS,
  STORE_SHELVES,
  searchStoreProducts,
  storePriceView,
  storeProductPath,
  type StoreImage,
  type StoreProduct,
  type StoreSettings,
  type StoreSpec,
  isStoreShelf,
  storeNeedsApproval,
} from "@/lib/store";
import "@/styles/workspace.css";

type Draft = {
  id: string;
  title: string;
  slug: string;
  slugTouched: boolean;
  brand: string;
  shelf: string;
  price: string;
  summary: string;
  description: string;
  specs: StoreSpec[];
  images: StoreImage[];
  featured: boolean;
  stock: string;
  approval: "" | "yes" | "no";
  options: StoreOptions;
};

const EMPTY_DRAFT: Draft = {
  id: "",
  title: "",
  slug: "",
  slugTouched: false,
  brand: "",
  shelf: STORE_SHELVES[0].slug,
  price: "",
  summary: "",
  description: "",
  specs: [],
  images: [],
  featured: false,
  stock: "",
  approval: "",
  options: NO_OPTIONS,
};

async function storeRequest(body?: Record<string, unknown>) {
  const response = await fetch("/api/store/admin", {
    method: body ? "POST" : "GET",
    cache: "no-store",
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) throw new Error(String(json.error || "The store is unavailable right now."));
  return json;
}

function draftOf(product: StoreProduct): Draft {
  return {
    id: product.id,
    title: product.title,
    slug: product.slug,
    slugTouched: true,
    brand: product.brand,
    shelf: product.shelf,
    price: product.priceCents === null ? "" : (product.priceCents / 100).toFixed(product.priceCents % 100 ? 2 : 0),
    summary: product.summary,
    description: product.description,
    specs: product.specs.map((spec) => ({ ...spec })),
    images: product.images.map((image) => ({ ...image })),
    featured: product.featured,
    stock: product.stockQty === null || product.stockQty === undefined ? "" : String(product.stockQty),
    approval: typeof product.needsApproval === "boolean" ? (product.needsApproval ? "yes" : "no") : "",
    options: product.options ?? NO_OPTIONS,
  };
}

function move<T>(list: readonly T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return [...list];
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Operations → Store (milestone 1). Staff add and edit products, publish or keep them as drafts,
 * set the order on each shelf, and set the store hero and intro. One price in rand, or blank for
 * Get Quote. Never a cost or a formula (owner rules in src/lib/store.ts).
 */
export function StoreTab({ setNotice, setError }: { setNotice: (value: string) => void; setError: (value: string) => void }) {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [settings, setSettings] = useState<StoreSettings>({ heroImage: "", heroAlt: "", heroRight: false, intro: STORE_DEFAULT_INTRO });
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [shelf, setShelf] = useState<string>("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [fieldError, setFieldError] = useState("");
  const [dragId, setDragId] = useState("");

  async function load() {
    const body = await storeRequest();
    setProducts(Array.isArray(body.products) ? (body.products as StoreProduct[]) : []);
    if (body.settings) setSettings(body.settings as StoreSettings);
    setLoaded(true);
  }

  useEffect(() => {
    load().catch((err) => setError((err as Error).message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(body: Record<string, unknown>, done: string) {
    setBusy(true);
    setFieldError("");
    try {
      const result = await storeRequest(body);
      await load();
      setNotice(done);
      return result;
    } catch (err) {
      setError((err as Error).message);
      setFieldError((err as Error).message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  const visible = useMemo(() => {
    const onShelf = shelf ? products.filter((product) => product.shelf === shelf) : products;
    return searchStoreProducts(onShelf, query);
  }, [products, shelf, query]);

  /** Reorder within one shelf (the order shoppers see under "Featured"). */
  async function reorderShelf(ids: string[]) {
    const ordered = ids;
    // Optimistic: show the new order straight away.
    const position = new Map(ordered.map((id, index) => [id, (index + 1) * 10]));
    setProducts((list) => list.map((product) => (position.has(product.id) ? { ...product, sort: position.get(product.id)! } : product)));
    await run({ action: "reorder", ids: ordered }, "Order saved.");
  }

  function nudge(product: StoreProduct, direction: -1 | 1) {
    const ids = visible.map((item) => item.id);
    const from = ids.indexOf(product.id);
    void reorderShelf(move(ids, from, from + direction));
  }

  function dropOn(target: StoreProduct) {
    if (!dragId || dragId === target.id) return;
    const ids = visible.map((item) => item.id);
    void reorderShelf(move(ids, ids.indexOf(dragId), ids.indexOf(target.id)));
    setDragId("");
  }

  async function save(publish?: boolean) {
    if (!draft) return;
    const product = {
      title: draft.title,
      slug: draft.slug,
      brand: draft.brand,
      shelf: draft.shelf,
      priceZar: draft.price.trim(),
      summary: draft.summary,
      description: draft.description,
      specs: draft.specs.filter((spec) => spec.label.trim() || spec.value.trim()),
      images: draft.images,
      featured: draft.featured,
      stockQty: draft.stock.trim(),
      needsApproval: draft.approval === "" ? null : draft.approval === "yes",
      options: draft.options,
      ...(publish === undefined ? {} : { active: publish }),
    };
    const result = draft.id
      ? await run({ action: "update", id: draft.id, product }, publish ? "Saved and published." : "Product saved.")
      : await run({ action: "create", product }, publish ? "Product added and published." : "Draft added.");
    if (result?.product) setDraft(draftOf(result.product as StoreProduct));
  }

  const shelfCounts = useMemo(() => {
    const counts = new Map<string, { live: number; drafts: number }>();
    for (const product of products) {
      const entry = counts.get(product.shelf) ?? { live: 0, drafts: 0 };
      if (product.active) entry.live += 1;
      else entry.drafts += 1;
      counts.set(product.shelf, entry);
    }
    return counts;
  }, [products]);

  const editing = draft ? products.find((product) => product.id === draft.id) : undefined;
  /** Where each version is sold from: it has no place of its own on a shelf. */
  const versionOf = useMemo(() => new Map(products.flatMap((product) => (product.options?.versions ?? []).filter((version) => version.productId !== product.id).map((version) => [version.productId, product.title] as const))), [products]);
  const saved = editing && draft ? JSON.stringify(editing.options ?? NO_OPTIONS) === JSON.stringify(draft.options) : false;
  const canReorder = Boolean(shelf) && !query.trim();

  return (
    <div className="store-ops">
      <div className="settings-grid">
        <section className="settings-panel" aria-labelledby="store-ops-products">
          <div className="eyebrow">STORE PRODUCTS · STAFF PREVIEW ONLY UNTIL LAUNCH</div>
          <h3 id="store-ops-products" style={{ marginTop: 12 }}>
            {products.length ? `${products.length} product${products.length === 1 ? "" : "s"}` : "No products yet"}
          </h3>
          <p className="field-help">
            Drafts are only visible here. Published products appear on /store, which only signed-in staff can open until the store launches. A
            blank price shows Get Quote.
          </p>
          <div className="form-grid" style={{ marginTop: 16 }}>
            <label className="field">
              Shelf
              <select value={shelf} onChange={(event) => setShelf(event.target.value)}>
                <option value="">All shelves</option>
                {STORE_SHELVES.map((item) => {
                  const count = shelfCounts.get(item.slug);
                  return (
                    <option key={item.slug} value={item.slug}>
                      {item.label}
                      {count ? ` (${count.live} live${count.drafts ? `, ${count.drafts} draft` : ""})` : ""}
                    </option>
                  );
                })}
              </select>
            </label>
            <label className="field">
              Search
              <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, brand or spec" />
            </label>
          </div>
          <div className="form-actions" style={{ marginTop: 16 }}>
            <button
              className="button red"
              type="button"
              disabled={busy}
              onClick={() => {
                setFieldError("");
                setDraft({ ...EMPTY_DRAFT, shelf: shelf || STORE_SHELVES[0].slug });
              }}
            >
              New product
            </button>
            {!canReorder && products.length > 1 ? <span className="field-help">Choose a shelf (and clear the search) to change the order.</span> : null}
          </div>
          {!loaded ? <p style={{ marginTop: 16 }}>Loading the store…</p> : null}
          {loaded && !visible.length ? (
            <p className="field-help" style={{ marginTop: 16 }}>
              {products.length ? "Nothing matches." : "The store starts empty. Add the first product with New product."}
            </p>
          ) : null}
          <ol className="staff-list store-ops-list" style={{ marginTop: 16 }} aria-label="Products">
            {visible.map((product, index) => {
              const price = storePriceView(product);
              return (
                <li
                  key={product.id}
                  className={`staff-row store-ops-row${draft?.id === product.id ? " is-editing" : ""}${dragId === product.id ? " is-dragging" : ""}`}
                  draggable={canReorder}
                  onDragStart={() => setDragId(product.id)}
                  onDragEnd={() => setDragId("")}
                  onDragOver={(event) => canReorder && event.preventDefault()}
                  onDrop={() => dropOn(product)}
                >
                  <span className="row-icon">
                    {product.images[0] ? <img src={product.images[0].src} alt="" width={40} height={40} style={{ objectFit: "contain" }} /> : <ShoppingBag size={19} />}
                  </span>
                  <span className="row-primary">
                    <strong>{product.title}</strong>
                    <small>
                      {product.brand} · {shelfLabel(product.shelf)} · {price.kind === "price" ? price.text : "Get Quote"}
                      {typeof product.stockQty === "number" ? ` · ${product.stockQty} to sell` : ""}
                      {product.options?.menus.length ? ` · ${product.options.menus.length} to choose` : ""}
                      {product.options?.extras.length ? ` · ${product.options.extras.length} offered with it` : ""}
                      {versionOf.has(product.id) ? ` · sold as a version of ${versionOf.get(product.id)}` : ""}
                    </small>
                  </span>
                  {product.featured ? <span className="badge">Featured</span> : null}
                  <span className={`badge ${product.active ? "" : "neutral"}`}>{product.active ? "Live" : "Draft"}</span>
                  {canReorder ? (
                    <span className="store-ops-order">
                      <button className="button outline small" type="button" aria-label={`Move ${product.title} up`} disabled={busy || index === 0} onClick={() => nudge(product, -1)}>
                        ↑
                      </button>
                      <button
                        className="button outline small"
                        type="button"
                        aria-label={`Move ${product.title} down`}
                        disabled={busy || index === visible.length - 1}
                        onClick={() => nudge(product, 1)}
                      >
                        ↓
                      </button>
                    </span>
                  ) : null}
                  <button
                    className="button outline small"
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setFieldError("");
                      setDraft(draftOf(product));
                    }}
                  >
                    Edit
                  </button>
                  <button
                    className="button outline small"
                    type="button"
                    disabled={busy}
                    onClick={() => void run({ action: product.active ? "unpublish" : "publish", id: product.id }, product.active ? "Moved back to draft." : "Published.")}
                  >
                    {product.active ? "Unpublish" : "Publish"}
                  </button>
                  <button
                    className="button outline small"
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void run(
                        { action: "update", id: product.id, product: { featured: !product.featured } },
                        product.featured ? "Taken out of Featured." : "Added to Featured at the top of its shelf.",
                      )
                    }
                  >
                    {product.featured ? "Unfeature" : "Feature"}
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <div style={{ display: "grid", gap: 28 }}>
          {draft ? (
            <ProductEditor
              draft={draft}
              setDraft={setDraft}
              busy={busy}
              error={fieldError}
              live={Boolean(editing?.active)}
              products={products}
              onCopy={saved ? (what, target, replace) => void run({ action: "copy-options", id: draft.id, what, shelf: target, replace }, "Copied to the other products on that shelf.") : undefined}
              onSave={(publish) => void save(publish)}
              onDelete={async () => {
                if (!draft.id) {
                  setDraft(null);
                  return;
                }
                if (!window.confirm(`Archive “${draft.title}” from the store? It will be hidden from shelves and kept in your archive.`)) return;
                const result = await run({ action: "archive", id: draft.id }, "Product archived.");
                if (result) setDraft(null);
              }}
              onClose={() => setDraft(null)}
            />
          ) : null}
          <StoreSettingsPanel settings={settings} busy={busy} onSave={(next) => void run({ action: "settings", ...next }, "Store settings saved.")} />
        </div>
      </div>
    </div>
  );
}

function ProductEditor({
  draft,
  setDraft,
  busy,
  error,
  live,
  products,
  onCopy,
  onSave,
  onDelete,
  onClose,
}: {
  draft: Draft;
  setDraft: (draft: Draft) => void;
  busy: boolean;
  error: string;
  live: boolean;
  products: StoreProduct[];
  onCopy?: (what: "menus" | "extras", shelf: string, replace: boolean) => void;
  onSave: (publish?: boolean) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const set = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const priceNumber = Number(draft.price.replace(/[\sR]/g, "").replace(",", "."));
  const pricePreview = draft.price.trim() === "" ? "Get Quote" : Number.isFinite(priceNumber) && priceNumber >= 0 ? formatStorePrice(Math.round(priceNumber * 100)) : "—";
  const previewHref = draft.id && draft.slug ? `${storeProductPath({ shelf: draft.shelf, slug: draft.slug })}${live ? "" : "?preview=1"}` : "";
  return (
    <section className="settings-panel store-ops-editor" aria-labelledby="store-ops-editor">
      <div className="panel-heading">
        <div>
          <div className="eyebrow">{draft.id ? (live ? "LIVE PRODUCT" : "DRAFT") : "NEW PRODUCT"}</div>
          <h3 id="store-ops-editor">{draft.title || "New product"}</h3>
        </div>
        <button className="button outline small" type="button" onClick={onClose} aria-label="Close the editor">
          Close
        </button>
      </div>
      <form
        className="form-grid"
        style={{ marginTop: 16 }}
        onSubmit={(event) => {
          event.preventDefault();
          onSave();
        }}
      >
        <label className="field full">
          Product name
          <input
            value={draft.title}
            maxLength={STORE_LIMITS.title}
            required
            onChange={(event) => set({ title: event.target.value, ...(draft.slugTouched ? {} : { slug: slugify(event.target.value) }) })}
          />
        </label>
        <label className="field">
          Brand
          <input value={draft.brand} maxLength={STORE_LIMITS.brand} required onChange={(event) => set({ brand: event.target.value })} />
        </label>
        <label className="field">
          Shelf
          <select value={draft.shelf} onChange={(event) => set({ shelf: event.target.value })}>
            {/* A product left on a retired shelf (e.g. Triggers) must be moved before it can be saved. */}
            {!isStoreShelf(draft.shelf) ? (
              <option value={draft.shelf} disabled>
                Retired shelf — choose one
              </option>
            ) : null}
            {STORE_SHELVES.map((shelf) => (
              <option key={shelf.slug} value={shelf.slug}>
                {shelf.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Web address
          <input
            value={draft.slug}
            maxLength={STORE_LIMITS.slug}
            required
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            onChange={(event) => set({ slug: event.target.value.toLowerCase(), slugTouched: true })}
          />
          <span className="field-help">/store/{draft.shelf}/{draft.slug || "…"}</span>
        </label>
        <label className="field">
          Price · ZAR
          <input inputMode="decimal" value={draft.price} placeholder="Blank = Get Quote" onChange={(event) => set({ price: event.target.value })} />
          <span className="field-help">Shoppers see: {pricePreview}</span>
        </label>
        <label className="field">
          Units you can sell
          <input inputMode="numeric" value={draft.stock} placeholder="Blank = not counted" onChange={(event) => set({ stock: event.target.value })} />
          <span className="field-help">Shoppers never see this. Orders stop when it reaches 0.</span>
        </label>
        <label className="field">
          Check orders before invoicing
          <select value={draft.approval} onChange={(event) => set({ approval: event.target.value as Draft["approval"] })}>
            <option value="">Shelf default ({storeNeedsApproval({ shelf: draft.shelf }) ? "check first" : "invoice straight away"})</option>
            <option value="yes">Check first, then invoice</option>
            <option value="no">Invoice straight away</option>
          </select>
          <span className="field-help">Use “check first” for items that need licence papers.</span>
        </label>
        <label className="field full">
          Summary (one or two lines)
          <input value={draft.summary} maxLength={STORE_LIMITS.summary} onChange={(event) => set({ summary: event.target.value })} />
        </label>
        <label className="field full store-ops-check">
          <input type="checkbox" checked={draft.featured} onChange={(event) => set({ featured: event.target.checked })} />
          Featured — show in the Featured section at the top of its shelf and of the store
        </label>
        <label className="field full">
          Description (About this item)
          <textarea value={draft.description} maxLength={STORE_LIMITS.description} rows={6} onChange={(event) => set({ description: event.target.value })} />
        </label>

        <fieldset className="field full store-ops-fieldset">
          <legend>Key specs (in order)</legend>
          {draft.specs.map((spec, index) => (
            <div className="store-ops-spec" key={index}>
              <input
                aria-label={`Spec ${index + 1} label`}
                placeholder="Label"
                value={spec.label}
                maxLength={STORE_LIMITS.specLabel}
                onChange={(event) => set({ specs: draft.specs.map((item, i) => (i === index ? { ...item, label: event.target.value } : item)) })}
              />
              <input
                aria-label={`Spec ${index + 1} value`}
                placeholder="Value"
                value={spec.value}
                maxLength={STORE_LIMITS.specValue}
                onChange={(event) => set({ specs: draft.specs.map((item, i) => (i === index ? { ...item, value: event.target.value } : item)) })}
              />
              <button className="button outline small" type="button" aria-label={`Move spec ${index + 1} up`} disabled={index === 0} onClick={() => set({ specs: move(draft.specs, index, index - 1) })}>
                ↑
              </button>
              <button
                className="button outline small"
                type="button"
                aria-label={`Move spec ${index + 1} down`}
                disabled={index === draft.specs.length - 1}
                onClick={() => set({ specs: move(draft.specs, index, index + 1) })}
              >
                ↓
              </button>
              <button className="button outline small" type="button" aria-label={`Remove spec ${index + 1}`} onClick={() => set({ specs: draft.specs.filter((_, i) => i !== index) })}>
                Remove
              </button>
            </div>
          ))}
          <button
            className="button outline small"
            type="button"
            disabled={draft.specs.length >= STORE_LIMITS.specs}
            onClick={() => set({ specs: [...draft.specs, { label: "", value: "" }] })}
          >
            Add a spec
          </button>
          <span className="field-help">Brand and shelf are shown automatically. Only enter specs you have from the maker’s sheet.</span>
        </fieldset>

        <StoreOptionsEditor options={draft.options} onChange={(options) => set({ options })} products={products} ownId={draft.id} busy={busy} onCopy={onCopy} />

        <fieldset className="field full store-ops-fieldset">
          <legend>Photos (first one is the card photo)</legend>
          {draft.images.map((image, index) => (
            <div className="store-ops-image" key={`${image.src}-${index}`}>
              <img src={image.src} alt="" width={72} height={72} />
              <input
                aria-label={`Photo ${index + 1} alt text`}
                placeholder="Describe the photo (alt text)"
                value={image.alt}
                maxLength={STORE_LIMITS.alt}
                onChange={(event) => set({ images: draft.images.map((item, i) => (i === index ? { ...item, alt: event.target.value } : item)) })}
              />
              <button className="button outline small" type="button" aria-label={`Move photo ${index + 1} earlier`} disabled={index === 0} onClick={() => set({ images: move(draft.images, index, index - 1) })}>
                ↑
              </button>
              <button
                className="button outline small"
                type="button"
                aria-label={`Move photo ${index + 1} later`}
                disabled={index === draft.images.length - 1}
                onClick={() => set({ images: move(draft.images, index, index + 1) })}
              >
                ↓
              </button>
              <button className="button outline small" type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => set({ images: draft.images.filter((_, i) => i !== index) })}>
                Remove
              </button>
            </div>
          ))}
          {draft.images.length < STORE_LIMITS.images ? (
            <PhotoUploadButton
              fit
              label="Upload a photo"
              onUploaded={(url) => {
                if (isSafeStoreImage(url)) set({ images: [...draft.images, { src: url, alt: "" }] });
              }}
            />
          ) : null}
          <span className="field-help">Use a photo that shows the whole product, best on a plain background. We place it in a 16:9 frame without cutting anything off.</span>
        </fieldset>

        {error ? (
          <p className="notice error full" role="alert">
            {error}
          </p>
        ) : null}
        <div className="form-actions full">
          <button className="button red" type="submit" disabled={busy}>
            {busy ? "Saving…" : draft.id ? "Save" : "Save as draft"}
          </button>
          {live ? null : (
            <button className="button outline" type="button" disabled={busy} onClick={() => onSave(true)}>
              {draft.id ? "Save and publish" : "Add and publish"}
            </button>
          )}
          {previewHref ? (
            <a className="button outline" href={previewHref} target="_blank" rel="noreferrer">
              Preview
            </a>
          ) : null}
          <button className="text-link" type="button" disabled={busy} onClick={onDelete}>
            {draft.id ? "Archive product" : "Discard"}
          </button>
        </div>
      </form>
    </section>
  );
}

function StoreSettingsPanel({ settings, busy, onSave }: { settings: StoreSettings; busy: boolean; onSave: (next: Omit<StoreSettings, "updatedAt" | "updatedBy">) => void }) {
  const [form, setForm] = useState({ heroImage: settings.heroImage, heroAlt: settings.heroAlt, heroRight: settings.heroRight, intro: settings.intro });
  useEffect(() => setForm({ heroImage: settings.heroImage, heroAlt: settings.heroAlt, heroRight: settings.heroRight, intro: settings.intro }), [settings]);
  return (
    <section className="settings-panel" aria-labelledby="store-ops-settings">
      <div className="eyebrow">STORE LANDING</div>
      <h3 id="store-ops-settings" style={{ marginTop: 12 }}>
        Hero and intro
      </h3>
      <p className="field-help">
        The hero is a field or lifestyle shot, never a product photo, and not a photo used on any other page. Use a 16:9 photo, best at
        2560 x 1440 pixels: the store shows all of it across the page, with the heading on top.
      </p>
      <form
        className="form-grid"
        style={{ marginTop: 16 }}
        onSubmit={(event) => {
          event.preventDefault();
          onSave(form);
        }}
      >
        <div className="field full">
          Hero photo
          {form.heroImage ? (
            <img src={form.heroImage} alt="" style={{ display: "block", width: "100%", height: "auto" }} />
          ) : (
            <span className="store-ops-noimage">
              <ImageIcon size={18} /> No hero photo yet
            </span>
          )}
          <span className="form-actions" style={{ marginTop: 8 }}>
            <PhotoUploadButton wide label={form.heroImage ? "Replace hero photo" : "Upload hero photo"} onUploaded={(url, right) => setForm({ ...form, heroImage: url, heroRight: right })} />
            {form.heroImage ? (
              <button className="text-link" type="button" onClick={() => setForm({ ...form, heroImage: "", heroAlt: "", heroRight: false })}>
                Remove
              </button>
            ) : null}
          </span>
        </div>
        {form.heroImage ? (
          <label className="field full">
            Where the words stand
            <select value={form.heroRight ? "right" : "left"} onChange={(event) => setForm({ ...form, heroRight: event.target.value === "right" })}>
              <option value="left">On the left of the photo</option>
              <option value="right">On the right of the photo</option>
            </select>
            <span className="field-help">We pick the calmer side when you upload a photo. Choose the side where the words cover nothing.</span>
          </label>
        ) : null}
        <label className="field full">
          Hero alt text
          <input value={form.heroAlt} maxLength={STORE_LIMITS.alt} onChange={(event) => setForm({ ...form, heroAlt: event.target.value })} placeholder="What the photo shows" />
        </label>
        <label className="field full">
          Intro under the heading
          <textarea value={form.intro} maxLength={STORE_LIMITS.intro} rows={3} onChange={(event) => setForm({ ...form, intro: event.target.value })} />
        </label>
        <div className="form-actions full">
          <button className="button red" type="submit" disabled={busy}>
            Save hero and intro
          </button>
          <a className="button outline" href="/store" target="_blank" rel="noreferrer">
            Open the store
          </a>
        </div>
      </form>
    </section>
  );
}
