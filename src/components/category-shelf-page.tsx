import { useEffect, useState } from "react";
import { InnerPage } from "@/components/inner-page";
import { ProductCard } from "@/components/product-card";
import { mergeShelfCards, type LiveShelfCard } from "@/lib/category-shelf";
import type { CollectionItem } from "@/lib/catalogue";

export function CategoryShelfPage({
  number,
  title,
  intro,
  kind,
  items,
}: {
  number: string;
  title: string;
  intro: string;
  kind: "actions" | "barrels" | "barreled-actions" | "optics" | "suppressors" | "triggers";
  items: CollectionItem[];
}) {
  const [live, setLive] = useState<LiveShelfCard[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/usa/prices", { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (data?.currency !== "ZAR" || data?.companyId !== 2 || !Array.isArray(data.items)) {
          setLive([]);
          return;
        }
        setLive(
          data.items.flatMap((item: LiveShelfCard) => {
            if (item?.shelf !== kind || !item.defaultCode || !(item.listPriceZar > 0)) return [];
            return [
              {
                name: item.name,
                defaultCode: item.defaultCode,
                listPriceZar: item.listPriceZar,
                shelf: item.shelf,
                category: item.category,
              },
            ];
          }),
        );
      })
      .catch(() => setLive([]));
    return () => controller.abort();
  }, [kind]);

  const cards = mergeShelfCards(items, live, kind);

  return (
    <InnerPage number={number} title={title} description={intro}>
      <section className="wrap catalogue-page category-shelf" aria-label={title}>
        {cards.length ? (
          <div className="collection-grid">
            {cards.map((card, index) => (
              <ProductCard key={card.item.slug} item={card.item} index={index} live={card.live} quote />
            ))}
          </div>
        ) : (
          <p className="category-empty">
            Nothing in this category is for sale yet. Email sales@customnation.co.za and we will quote it.
          </p>
        )}
      </section>
    </InnerPage>
  );
}
