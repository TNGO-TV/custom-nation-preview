import { collection, type CollectionItem } from "@/lib/catalogue";

const barreled = /barrelled|barreled/i;

/** Combined action cards already cover these singles — keep the shelf to one card per family. */
const ACTIONS_SHELF_HIDE = new Set([
  "lone-peak-fuzion",
  "lone-peak-razor",
  "terminus-zeus",
  "terminus-apollo-lite",
]);

export function shelfItems(kind: "actions" | "barrels" | "barreled-actions" | "optics" | "suppressors" | "triggers") {
  return collection.filter((item) => matches(kind, item)).filter((item) => {
    if (kind !== "actions") return true;
    return !ACTIONS_SHELF_HIDE.has(item.slug);
  });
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

/** Hand-picked cards stay. A live row can price a matching card. Unmatched catalogue rows are not added. */
export function mergeShelfCards(items: CollectionItem[], live: LiveShelfCard[] | null, kind: string) {
  const pool = (live ?? []).filter(
    (row) => row.shelf === kind && row.defaultCode && typeof row.listPriceZar === "number" && row.listPriceZar > 0,
  );
  const used = new Set<string>();
  return items.map((item) => {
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
}
