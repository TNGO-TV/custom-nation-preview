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
