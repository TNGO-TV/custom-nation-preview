import { collection, type CollectionItem } from "@/lib/catalogue";

const barreled = /barrelled|barreled/i;

export function shelfItems(kind: "actions" | "barrels" | "barreled-actions" | "optics" | "suppressors" | "triggers") {
  return collection.filter((item) => matches(kind, item));
}

function matches(kind: string, item: CollectionItem) {
  const text = `${item.slug} ${item.name} ${item.category}`;
  if (kind === "barreled-actions") return barreled.test(text);
  if (kind === "actions") return item.category === "Actions" && !barreled.test(text);
  if (kind === "barrels") return item.category === "Barrels";
  if (kind === "optics") return item.category === "Optics";
  if (kind === "suppressors") return item.category === "Suppressors";
  if (kind === "triggers") return item.category === "Triggers";
  return false;
}

export type LiveShelfCard = {
  name: string;
  defaultCode: string;
  listPriceZar: number;
  shelf: string;
  category?: string;
};

export type ShelfLive = {
  code: string;
  listPriceZar: number;
  category: string;
  shelf: string;
};

function norm(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Catalogue cards stay. Odoo is the price and the way a new product appears. */
export function mergeShelfCards(items: CollectionItem[], live: LiveShelfCard[] | null, kind: string) {
  const pool = (live ?? []).filter(
    (row) => row.shelf === kind && row.defaultCode && typeof row.listPriceZar === "number" && row.listPriceZar > 0,
  );
  const used = new Set<string>();
  const cards = items.map((item) => {
    const hit = pool.find((row) => !used.has(row.defaultCode) && norm(row.name) === norm(item.name));
    if (!hit) return { item, live: null as ShelfLive | null };
    used.add(hit.defaultCode);
    const priced: ShelfLive = {
      code: hit.defaultCode,
      listPriceZar: hit.listPriceZar,
      category: hit.category || item.category,
      shelf: kind,
    };
    return { item, live: priced };
  });
  for (const row of pool) {
    if (used.has(row.defaultCode)) continue;
    used.add(row.defaultCode);
    const slug = `sale-${row.defaultCode.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
    cards.push({
      item: {
        slug: slug || "sale-item",
        name: row.name,
        brand: "Custom Nation",
        brandSlug: "custom-nation",
        category: row.category || itemCategory(kind),
        image: "",
        width: 0,
        height: 0,
        description: "",
      },
      live: {
        code: row.defaultCode,
        listPriceZar: row.listPriceZar,
        category: row.category || itemCategory(kind),
        shelf: kind,
      } satisfies ShelfLive,
    });
  }
  return cards;
}

function itemCategory(kind: string) {
  if (kind === "barreled-actions") return "Barreled actions";
  if (kind === "actions") return "Actions";
  if (kind === "barrels") return "Barrels";
  if (kind === "optics") return "Optics";
  if (kind === "suppressors") return "Suppressors";
  if (kind === "triggers") return "Triggers";
  return "Product";
}
