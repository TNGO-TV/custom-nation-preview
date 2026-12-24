import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import {
  bannedStoreCopy,
  featuredProducts,
  filterStoreProducts,
  formatStorePrice,
  groupByShelf,
  isSafeStoreImage,
  isStoreShelf,
  isStoreSlug,
  relatedStoreProducts,
  searchStoreProducts,
  slugify,
  sortStoreProducts,
  stockedShelves,
  STORE_SHELVES,
  storePriceView,
  storeProductPath,
  storeShelf,
  type StoreProduct,
} from "./store.ts";
import { STORE_ROBOTS_HIDDEN, STORE_SEO, storeProductSeo, storeShelfSeo } from "./store-seo.ts";

const root = new URL("../../", import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), "utf8");

function product(overrides: Partial<StoreProduct> = {}): StoreProduct {
  return {
    id: overrides.id ?? overrides.slug ?? "p1",
    slug: "test-item",
    title: "Test item",
    brand: "Test Brand",
    shelf: "optics",
    priceCents: 1_250_000,
    summary: "",
    description: "",
    specs: [],
    images: [],
    active: true,
    featured: false,
    sort: 10,
    createdAt: "2026-11-20T10:00:00.000Z",
    updatedAt: "2026-11-20T10:00:00.000Z",
    ...overrides,
  };
}

describe("store shelves: one constant, in Jonathan's order", () => {
  it("lists exactly Jonathan's eight shelves, in his order (25 Nov 2026)", () => {
    assert.deepEqual(
      STORE_SHELVES.map((shelf) => shelf.label),
      ["Chassis and stocks", "Actions", "Barrels", "Barreled actions", "Full rifles", "Optics", "Suppressors", "Accessories"],
    );
    assert.equal(new Set(STORE_SHELVES.map((shelf) => shelf.slug)).size, STORE_SHELVES.length);
    for (const shelf of STORE_SHELVES) assert.ok(isStoreSlug(shelf.slug), shelf.slug);
  });
  it("shoppers only ever see shelves that have something on them", () => {
    assert.deepEqual(stockedShelves([]), []);
    assert.deepEqual(
      stockedShelves([product({ shelf: "accessories" }), product({ shelf: "chassis-stocks" }), product({ shelf: "accessories" })]).map((s) => s.slug),
      ["chassis-stocks", "accessories"],
    );
    // The public filter, strip and lists read the stocked shelves, never the full constant.
    for (const file of ["src/components/store-blocks.tsx", "src/components/store-pages.tsx"]) {
      assert.doesNotMatch(read(file), /STORE_SHELVES/, file);
    }
    assert.doesNotMatch(read("src/components/store-pages.tsx"), /Coming to the store|Nothing on this shelf yet/);
  });
  it("is the only shelf list in the store code", () => {
    for (const file of ["src/components/store-blocks.tsx", "src/components/store-pages.tsx", "src/components/store-tab.tsx", "server/store-api.ts"]) {
      const source = read(file);
      assert.doesNotMatch(source, /"barreled-actions"\s*,\s*"/, `${file} must read STORE_SHELVES, not its own list`);
    }
  });
  it("routes only known shelves; anything else is a 404", () => {
    assert.equal(storeShelf("optics")?.label, "Optics");
    assert.equal(storeShelf("chassis-stocks")?.label, "Chassis and stocks");
    assert.equal(storeShelf("rifles")?.label, "Full rifles");
    for (const bad of ["", "nope", "triggers", "mounts-rings", "stocks-chassis", "Optics", "optics/", "../optics", "cart"]) {
      assert.equal(storeShelf(bad), null, bad);
      assert.equal(isStoreShelf(bad), false, bad);
    }
  });
  it("routes call notFound for unknown shelves and products", () => {
    const shelfRoute = read("src/routes/store_.$shelf.tsx");
    assert.match(shelfRoute, /if \(!shelf\) throw notFound\(\)/);
    // A shelf with nothing live on it does not exist for shoppers.
    assert.match(shelfRoute, /if \(!products\.some\(\(product\) => product\.shelf === shelf\.slug\)\) throw notFound\(\)/);
    const productRoute = read("src/routes/store_.$shelf_.$slug.tsx");
    assert.match(productRoute, /if \(!storeShelf\(params\.shelf\) \|\| !isStoreSlug\(params\.slug\)\) throw notFound\(\)/);
    assert.match(productRoute, /if \(!product\) throw notFound\(\)/);
  });
});

describe("slugs and photos", () => {
  it("accepts lower-case hyphenated slugs only", () => {
    for (const ok of ["falcon-s40i", "ab", "a1-b2-c3"]) assert.ok(isStoreSlug(ok), ok);
    for (const bad of ["A-b", "a--b", "-ab", "ab-", "a b", "a/b", "a", "x".repeat(81), "ünï"]) assert.equal(isStoreSlug(bad), false, bad);
    assert.equal(slugify("Falcon S40i+ 5–25×50 & Rings"), "falcon-s40i-5-25-50-and-rings");
    assert.equal(storeProductPath({ shelf: "optics", slug: "falcon-s40i" }), "/store/optics/falcon-s40i");
  });
  it("only allows same-site media", () => {
    assert.ok(isSafeStoreImage("/images/uploads/0f8c5a8e-7a0b-4b6e-9c1f-1234567890ab.jpg"));
    assert.ok(isSafeStoreImage("/images/heroes/home-hero-mountain.jpg"));
    for (const bad of [
      "https://evil.example/x.jpg",
      "//evil.example/x.jpg",
      "/images/../secrets.jpg",
      "/images/uploads/x.svg",
      "javascript:alert(1)",
      "/api/media",
      "/images/a.jpg?x=1",
      "data:image/png;base64,AAAA",
    ]) {
      assert.equal(isSafeStoreImage(bad), false, bad);
    }
  });
});

describe("price display: one price in rand, or Get Quote", () => {
  it("formats one ZAR figure", () => {
    assert.equal(formatStorePrice(1_250_000), "R 12 500");
    assert.equal(formatStorePrice(99_900), "R 999");
    assert.equal(formatStorePrice(123_456_750), "R 1 234 567,50");
    assert.equal(formatStorePrice(0), "R 0");
  });
  it("shows Get Quote when there is no price", () => {
    assert.deepEqual(storePriceView({ priceCents: null }), { kind: "quote", text: "Get Quote" });
    assert.deepEqual(storePriceView({ priceCents: 1_000 }), { kind: "price", text: "R 10" });
    assert.equal(storePriceView({ priceCents: Number.NaN }).kind, "quote");
  });
  it("the card and product page render price OR Get Quote, never both, and never a build-up", () => {
    const blocks = read("src/components/store-blocks.tsx");
    const pages = read("src/components/store-pages.tsx");
    assert.match(blocks, /price\.kind === "quote" \?/);
    // The product page: a quoted product has the quote button in place of its price and the cart button.
    const buy = read("src/components/store-buy.tsx");
    assert.match(buy, /const quoted = state\.priceCents === null;/);
    assert.match(buy, /\{quoted \? \(/);
    assert.doesNotMatch(buy, /priceCents\s*[*/+-]/, "the rules in store-choices.ts work out the price");
    for (const source of [blocks, pages]) {
      assert.doesNotMatch(source, /priceCents\s*[*/+-]/, "no arithmetic on prices in the UI");
      assert.doesNotMatch(source, /formatStorePrice\(/, "only storePriceView decides what is shown");
    }
  });
});

describe("store copy rules", () => {
  const storeFiles = [
    "src/components/store-blocks.tsx",
    "src/components/store-buy.tsx",
    "src/components/store-options-editor.tsx",
    "src/lib/store-choices.ts",
    "src/components/store-journey.tsx",
    "src/components/store-pages.tsx",
    "src/components/store-tab.tsx",
    "src/routes/store.tsx",
    "src/routes/store_.$shelf.tsx",
    "src/routes/store_.$shelf_.$slug.tsx",
    "src/styles/store.css",
  ];
  it("no VAT, stock, licence, delivery-choice or banned words anywhere on the store", () => {
    for (const file of storeFiles) {
      const source = read(file);
      assert.deepEqual(bannedStoreCopy(source), [], file);
      assert.doesNotMatch(source, /stock(?:\s|-)?(?:count|level|label|status)|in-stock|out-of-stock|low stock/i, file);
      assert.doesNotMatch(source, /licen[cs]e (?:required|needed|label)/i, file);
      assert.doesNotMatch(source, /price on request|by hand|\bmakers\b/i, file);
      assert.doesNotMatch(source, /\bVAT\b|excl\.|incl\./, file);
      assert.doesNotMatch(source, /collect(?:ion)? or deliver|delivery option|choose delivery/i, file);
    }
  });
  it("the filter bar has no in-stock or licence filter", () => {
    const blocks = read("src/components/store-blocks.tsx");
    const filterBar = blocks.slice(blocks.indexOf("export function StoreFilterBar"), blocks.indexOf("export function ShelfLinks"));
    assert.deepEqual([...filterBar.matchAll(/name="(\w+)"/g)].map((match) => match[1]).sort(), ["brand", "q", "shelf", "sort"]);
  });
  it("refuses any delivery or collection choice wording (owner rule: no delivery choice)", () => {
    for (const text of [
      "Choose delivery or collection",
      "Collection or Delivery?",
      "deliver / collect",
      "Deliver or collect",
      "Pick-up or delivery",
      "Courier or collect",
      "Shipping options",
      "Delivery choices",
      "Collection, delivery",
      "Pay on collection",
      "Stock: 3",
      "vat inclusive",
      "Shipping / pick up",
      "Pick up or delivery",
      "Delivery or pick up",
      "stock 3 left",
      "Stock 3",
      "Only 3 left",
      "Courier options",
      "Pay on delivery",
      "choose your delivery",
      "Collect or deliver",
      "Delivery / collection at checkout",
      "Collection or delivery",
      "Shipping or collection",
      "Pick a delivery method",
      "Delivery options",
    ]) {
      assert.ok(bannedStoreCopy(text).length, text);
    }
    for (const text of ["Delivered to Custom Nation in Pretoria", "Stocks & chassis", "Chassis and stocks", "Full rifles", "A collection of optics", "Collection of hunting rifles", "Ships from the USA to OR Tambo", "3 left-handed actions", "Left-hand bolt, 2 left-hand stocks"]) {
      assert.deepEqual(bannedStoreCopy(text), [], text);
    }
  });
  it("the banned-copy check catches what it should, and not shelf names", () => {
    assert.ok(bannedStoreCopy("Price on request").length);
    assert.ok(bannedStoreCopy("Excl. VAT").length);
    assert.ok(bannedStoreCopy("Only 2 in stock").length);
    assert.ok(bannedStoreCopy("Licence required").length);
    assert.ok(bannedStoreCopy("Built by hand by makers").length);
    assert.deepEqual(bannedStoreCopy("Stocks & chassis: Grayboe stock with a carbon barrel"), []);
  });
  it("headings: only the pipe is red", () => {
    const css = read("src/styles/store.css");
    assert.match(css, /\.st-heading \.st-pipe \{\s*color: var\(--st-red\);/);
    assert.match(css, /\.st-heading \{[^}]*color: var\(--st-ink\);/);
    // The only colour that is not a neutral is the Custom Nation red.
    const colours = new Set([...css.matchAll(/#[0-9a-f]{6}\b/gi)].map((match) => match[0].toLowerCase()));
    const allowed = new Set(["#111814", "#242621", "#686b60", "#b8baab", "#e8e3d9", "#c9c5ba", "#f2efe7", "#fcfaf4", "#ad322c", "#dcdcd7", "#3b3e37", "#242722", "#8a8f86", "#d8d3c8", "#8d2824"]);
    for (const colour of colours) assert.ok(allowed.has(colour), `unexpected colour ${colour}`);
  });
});

describe("store SEO while hidden", () => {
  it("every store page says noindex, nofollow and has no Product/Offer schema", () => {
    assert.equal(STORE_ROBOTS_HIDDEN, "noindex, nofollow");
    const seo = read("src/lib/store-seo.ts");
    assert.equal((seo.match(/robots: STORE_ROBOTS_HIDDEN/g) || []).length, 3, "landing, shelf and product heads");
    assert.equal((seo.match(/crumbs: \[/g) || []).length, 3);
    for (const file of ["src/lib/store-seo.ts", "src/routes/store.tsx", "src/routes/store_.$shelf.tsx", "src/routes/store_.$shelf_.$slug.tsx"]) {
      const source = read(file);
      assert.doesNotMatch(source, /"@type":\s*"(?:Product|Offer|AggregateOffer)"|schema\.org\/(?:Product|Offer)/, file);
    }
    for (const [file, head] of [
      ["src/routes/store.tsx", "storeLandingHead"],
      ["src/routes/store_.$shelf.tsx", "storeShelfHead"],
      ["src/routes/store_.$shelf_.$slug.tsx", "storeProductHead"],
    ]) {
      const source = read(file);
      assert.match(source, new RegExp(head), file);
      // Even a store 404 stays noindex.
      assert.match(source, /loaderData\?\.head \?\? \{ meta: \[\{ name: "robots", content: "noindex, nofollow" \}\] \}/, file);
    }
  });
  it("titles and descriptions stay inside the limits", () => {
    assert.ok(STORE_SEO.title.length <= 60 && STORE_SEO.description.length <= 155);
    for (const shelf of STORE_SHELVES) {
      const seo = storeShelfSeo(shelf);
      assert.ok(seo.title.length <= 60 && seo.description.length <= 155, shelf.slug);
    }
    const long = storeProductSeo({ title: "X".repeat(90), brand: "Brand", summary: "Y ".repeat(120) }, STORE_SHELVES[0]);
    assert.ok(long.title.length <= 60 && long.description.length <= 155);
  });
  it("no store link in the public header, footer or sitemap", () => {
    for (const file of ["src/components/site-chrome.tsx", "src/lib/sitemap.ts"]) {
      assert.doesNotMatch(read(file), /["'`]\/store\b/, file);
    }
  });
});

describe("search, filters, sort and grouping", () => {
  const items = [
    product({ id: "a", slug: "alpha-scope", title: "Alpha Scope", brand: "Falcon", shelf: "optics", priceCents: 500_000, sort: 20, createdAt: "2026-11-01T00:00:00Z", specs: [{ label: "Magnification", value: "5-25x" }] }),
    product({ id: "b", slug: "bravo-trigger", title: "Bravo Trigger", brand: "TriggerTech", shelf: "accessories", priceCents: null, sort: 10, createdAt: "2026-11-24T00:00:00Z" }),
    product({ id: "c", slug: "charlie-scope", title: "Charlie Scope", brand: "Falcon", shelf: "optics", priceCents: 100_000, sort: 10, createdAt: "2026-10-01T00:00:00Z" }),
    product({ id: "d", slug: "delta-rifle", title: "Délta Rifle", brand: "Hardy", shelf: "rifles", priceCents: 9_000_000, sort: 10, createdAt: "2026-11-10T00:00:00Z" }),
  ];
  it("searches title, brand, shelf and specs (every word, accents folded)", () => {
    assert.deepEqual(searchStoreProducts(items, "falcon").map((p) => p.id).sort(), ["a", "c"]);
    assert.deepEqual(searchStoreProducts(items, "5-25x").map((p) => p.id), ["a"]);
    assert.deepEqual(searchStoreProducts(items, "accessories").map((p) => p.id), ["b"]);
    assert.deepEqual(searchStoreProducts(items, "delta").map((p) => p.id), ["d"]);
    assert.deepEqual(searchStoreProducts(items, "falcon trigger"), []);
    assert.equal(searchStoreProducts(items, "  ").length, 4);
  });
  it("filters by brand and shelf and sorts; Get Quote follows priced items", () => {
    assert.deepEqual(filterStoreProducts(items, { brand: "Falcon" }).map((p) => p.id), ["c", "a"]);
    assert.deepEqual(filterStoreProducts(items, { shelf: "optics", sort: "price-desc" }).map((p) => p.id), ["a", "c"]);
    assert.deepEqual(sortStoreProducts(items, "price-asc").map((p) => p.id), ["c", "a", "d", "b"]);
    assert.deepEqual(sortStoreProducts(items, "price-desc").map((p) => p.id), ["d", "a", "c", "b"]);
    assert.deepEqual(sortStoreProducts(items, "newest").map((p) => p.id), ["b", "d", "a", "c"]);
    assert.deepEqual(sortStoreProducts(items, "name").map((p) => p.id), ["a", "b", "c", "d"]);
  });
  it("groups by shelf in the constant's order", () => {
    assert.deepEqual(groupByShelf(items).map((g) => g.shelf.slug), ["rifles", "optics", "accessories"]);
  });
  it("Featured: only ticked products, keeping the staff order", () => {
    const list = sortStoreProducts([...items.slice(0, 3), product({ id: "e", slug: "echo", shelf: "optics", featured: true, sort: 5 }), { ...items[2], featured: true }]);
    assert.deepEqual(featuredProducts(list).map((p) => p.id), ["e", "c"]);
    assert.deepEqual(featuredProducts(items), []);
    // On /store: shelf by shelf in Jonathan's order, never interleaved by the per-shelf sort numbers.
    const mixed = [
      product({ id: "o1", slug: "o1", shelf: "optics", featured: true, sort: 10 }),
      product({ id: "a1", slug: "a1", shelf: "actions", featured: true, sort: 10 }),
      product({ id: "o2", slug: "o2", shelf: "optics", featured: true, sort: 20 }),
      product({ id: "a2", slug: "a2", shelf: "actions", featured: true, sort: 20 }),
    ];
    assert.deepEqual(featuredProducts(sortStoreProducts(mixed)).map((p) => p.id), ["a1", "a2", "o1", "o2"]);
  });
  it("related items: same shelf, then same brand, never the item itself", () => {
    assert.deepEqual(relatedStoreProducts(items[0], items).map((p) => p.id), ["c"]);
    assert.deepEqual(relatedStoreProducts(items[1], items), []);
  });
});

describe("store files exist where the build expects them", () => {
  it("has the migration with the right columns and indexes", () => {
    const migrations = readdirSync(new URL("migrations/cms/", root)).filter((file) => file.endsWith(".sql")).sort();
    assert.ok(migrations.includes("0012_store_products.sql"));
    const sql = read("migrations/cms/0012_store_products.sql");
    for (const column of ["slug TEXT NOT NULL UNIQUE", "price_cents INTEGER", "specs_json", "images_json", "active INTEGER NOT NULL DEFAULT 0", "featured INTEGER NOT NULL DEFAULT 0", "updated_by"]) {
      assert.ok(sql.includes(column), column);
    }
    assert.match(sql, /CREATE INDEX IF NOT EXISTS store_products_shelf/);
    assert.match(sql, /CREATE INDEX IF NOT EXISTS store_products_active/);
    assert.match(sql, /CREATE TABLE IF NOT EXISTS store_settings/);
  });
});

/**
 * The store must not be in any public page's source while it is hidden. Route loaders and heads
 * are in the main bundle with __root, so no module reachable from __root or a public route by a
 * static import may import a store module. (Store routes load them with dynamic imports.)
 */
describe("store modules stay out of the public bundle", () => {
  const STORE_MODULES = /(?:^|\/)(?:lib\/store(?:-loader|-seo)?|components\/store-(?:blocks|cart|pages|tab)|styles\/store\.css)(?:\.tsx?|\.css)?$/;
  function resolve(from: string, spec: string): string | null {
    let base: string;
    if (spec.startsWith("@/")) base = `src/${spec.slice(2)}`;
    else if (spec.startsWith(".")) base = new URL(spec, new URL(from, root)).pathname.slice(new URL(root).pathname.length);
    else return null;
    for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) {
      try {
        readFileSync(new URL(candidate, root));
        return candidate;
      } catch {
        /* try the next one */
      }
    }
    return null;
  }
  function staticImports(file: string): string[] {
    const source = read(file);
    const specs = [...source.matchAll(/^\s*import\s+(?!type\b)(?:[^"';]*?from\s+)?["']([^"']+)["']/gm)].map((match) => match[1]);
    return specs.map((spec) => resolve(file, spec)).filter((value): value is string => Boolean(value));
  }
  function reach(start: string[]) {
    const seen = new Set<string>();
    const stack = [...start];
    while (stack.length) {
      const file = stack.pop()!;
      if (seen.has(file)) continue;
      seen.add(file);
      if (!/\.(?:tsx?|mjs|js)$/.test(file)) continue;
      stack.push(...staticImports(file));
    }
    return seen;
  }
  it("nothing reachable from __root or a public route imports a store module", () => {
    const routes = readdirSync(new URL("src/routes/", root))
      .filter((file) => file.endsWith(".tsx") && !file.startsWith("store") && !file.startsWith("operations"))
      .map((file) => `src/routes/${file}`);
    // routeTree.gen.ts (via router.tsx) only reaches the store routes, which import store modules dynamically (checked below).
    const reached = reach(["src/routes/__root.tsx", ...routes]);
    const leaks = [...reached].filter((file) => STORE_MODULES.test(file));
    assert.deepEqual(leaks, []);
  });
  it("the store routes import store modules only dynamically (components are split by the router)", () => {
    for (const file of [
      "src/routes/store.tsx",
      "src/routes/store_.$shelf.tsx",
      "src/routes/store_.$shelf_.$slug.tsx",
      "src/routes/store_.cart.tsx",
      "src/routes/store_.checkout.tsx",
    ]) {
      const imports = staticImports(file);
      assert.deepEqual(
        imports.filter((path) => STORE_MODULES.test(path) && !path.endsWith("store-pages.tsx")),
        [],
        `${file} must use await import("@/lib/…") in its loader`,
      );
    }
    assert.doesNotMatch(read("src/lib/public-seo.ts"), /STORE_SEO|storeShelfSeo|storeProductSeo|EFT from your invoice/);
  });
});
